import React, { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  ImagePlus,
  Layers,
  Loader2,
  MessageSquare,
  Palette,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { requestPosterVisualAudit } from '../lib/apiClient';
import {
  compressImageFileForAudit,
  extractImageFilesFromClipboard,
  type UploadedAuditImage,
} from '../lib/imageUploadCompress';
import type {
  BrandBrain,
  OutputLanguage,
  PosterVisualAuditResult,
  PosterVisualAuditSegment,
} from '../shared/marketingTypes';
import { computeOverallVpVerdict, verdictBadgeStyles } from './BrandVpArchitectSection';
import { PromptCopyHelperBar } from './PromptCopyHelperBar';

interface PosterVisualAuditPanelProps {
  activeBrand: BrandBrain;
  language: OutputLanguage;
  initialPosterDataUrl?: string;
  initialPosterLabel?: string;
  onCreateVisualStudioPoster?: (audit: PosterVisualAuditResult) => void;
  onSendCopyToQueue?: (audit: PosterVisualAuditResult) => void;
  onNotify?: (message: string) => void;
}

const SEGMENT_OPTIONS: Array<{
  id: PosterVisualAuditSegment;
  label: string;
  hint: string;
}> = [
  { id: 'auto', label: 'Otomatis Deteksi', hint: 'AI baca segmen langsung dari gambar' },
  { id: 'retail', label: 'Retail / Pemakai Harian', hint: 'Pembeli rumah tangga & pemakaian rutin' },
  { id: 'beginner', label: 'Pemula / Coba Produk', hint: 'Pembeli baru yang masih ragu risiko' },
  { id: 'gift-corporate', label: 'Kado / Corporate Gift', hint: 'Hadiah personal, hamper & kantor' },
  { id: 'b2b-wholesale', label: 'B2B / Grosir & Mitra', hint: 'Reseller, kafe, hotel & pembelian besar' },
];

function scoreTone(score: number): { ring: string; badge: string; bar: string } {
  if (score >= 75) {
    return {
      ring: 'border-emerald-200 bg-emerald-50/50',
      badge: 'text-emerald-700 bg-emerald-100',
      bar: 'bg-emerald-500',
    };
  }
  if (score >= 50) {
    return {
      ring: 'border-amber-200 bg-amber-50/50',
      badge: 'text-amber-800 bg-amber-100',
      bar: 'bg-amber-500',
    };
  }
  return {
    ring: 'border-rose-200 bg-rose-50/60',
    badge: 'text-rose-700 bg-rose-100',
    bar: 'bg-rose-500',
  };
}

export const PosterVisualAuditPanel: React.FC<PosterVisualAuditPanelProps> = ({
  activeBrand,
  language,
  initialPosterDataUrl,
  initialPosterLabel,
  onCreateVisualStudioPoster,
  onSendCopyToQueue,
  onNotify,
}) => {
  const [posterImages, setPosterImages] = useState<UploadedAuditImage[]>([]);
  const [targetSegment, setTargetSegment] = useState<PosterVisualAuditSegment>('auto');
  const [posterContextNote, setPosterContextNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isAuditing, setIsAuditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PosterVisualAuditResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialPosterDataUrl) {
      const approxKb = Math.max(1, Math.round((initialPosterDataUrl.length * 3) / 4 / 1024));
      setPosterImages([
        {
          id: `studio-poster-${Date.now()}`,
          dataUrl: initialPosterDataUrl,
          label: initialPosterLabel || 'Draft Visual Studio 4:5',
          sizeKb: approxKb,
        },
      ]);
      setResult(null);
      setError(null);
    }
  }, [initialPosterDataUrl, initialPosterLabel]);

  async function addFiles(files: File[]) {
    if (!files.length) return;
    setError(null);
    const remaining = Math.max(0, 4 - posterImages.length);
    if (remaining === 0) {
      setError('Maksimal 4 gambar poster/slide sekaligus. Hapus salah satu untuk mengganti.');
      return;
    }
    try {
      const processed: UploadedAuditImage[] = [];
      for (let i = 0; i < Math.min(files.length, remaining); i += 1) {
        const compressed = await compressImageFileForAudit(files[i], {
          maxDim: 1280,
          quality: 0.84,
          defaultLabel: `Poster / Slide ${posterImages.length + i + 1}`,
        });
        processed.push(compressed);
      }
      setPosterImages((prev) => [...prev, ...processed].slice(0, 4));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file gambar poster.');
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLDivElement>) {
    const pasted = extractImageFilesFromClipboard(e.clipboardData);
    if (pasted.length > 0) {
      e.preventDefault();
      void addFiles(pasted);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files || []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (dropped.length > 0) {
      void addFiles(dropped);
    }
  }

  async function handleRunAudit() {
    if (posterImages.length === 0 || isAuditing) return;
    setIsAuditing(true);
    setError(null);
    try {
      const { data } = await requestPosterVisualAudit({
        brand: activeBrand,
        posterImages: posterImages.map((img) => ({ dataUrl: img.dataUrl, label: img.label })),
        targetSegment,
        posterContextNote: posterContextNote.trim() || undefined,
        language,
      });
      setResult(data);
      onNotify?.(
        `Audit Silent Selling selesai — Estetika ${data.aestheticsScore}/100 vs Kekuatan VP ${data.silentSellingScore}/100.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Audit Poster & Visual Value Proposition gagal dijalankan.'
      );
    } finally {
      setIsAuditing(false);
    }
  }

  function copySnippet(key: string, label: string, text: string) {
    if (!text.trim()) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      onNotify?.(`${label} berhasil disalin.`);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    });
  }

  const fivePillarCards = result
    ? [
        {
          title: '1. Hook 3 Detik Pertama (Headline)',
          item: result.fivePillars.hook3Seconds,
        },
        {
          title: '2. Deteksi Tabrakan Segmen (1 Poster = 1 Segmen)',
          item: result.fivePillars.segmentCollision,
        },
        {
          title: '3. Rational Value, Price Anchoring & Hitung Pakai',
          item: result.fivePillars.rationalValueAndPriceAnchoring,
        },
        {
          title: '4. Trust Signals & Kepatuhan Etika (BPOM/Guardrail)',
          item: result.fivePillars.trustSignalsAndCompliance,
        },
        {
          title: '5. Call-to-Action (CTA) & Kemudahan Order',
          item: result.fivePillars.ctaAndOrderFriction,
        },
      ]
    : [];

  return (
    <div className="space-y-5" onPaste={handlePaste}>
      {/* Upload & Segment Context Box */}
      <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Eye className="h-3 w-3" />
              Silent Selling Tester · Multimodal Visual Audit
            </div>
            <h2 className="mt-2 text-base font-bold text-[#162A47]">
              Audit Poster &amp; Visual Value Proposition ({activeBrand.brandName})
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] leading-relaxed max-w-3xl">
              Unggah poster, brosur, slide pertama marketplace, atau banner klien (1–4 gambar). AI
              otomatis membandingkan visual poster dengan <strong>Brand Brain aktif</strong> &amp;
              aturan <strong>Guardrail/BPOM</strong> untuk memisahkan Skor Estetika Desain vs Skor
              Kekuatan Value Proposition.
            </p>
          </div>
          <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800">
            Acuan: Brand Brain {activeBrand.brandName} · 2 Kredit AI
          </span>
        </div>

        <PromptCopyHelperBar variant="poster" onNotify={onNotify} />

        {/* Dropzone / Paste Area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-5 transition-colors ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/70'
              : 'border-[#D5CCBE] bg-[#FAF6F0]/60 hover:border-[#1A7A62]/60'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#E6DFD5] text-[#1A7A62]">
                <ImagePlus className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#162A47]">
                  Tarik-lepas gambar poster di sini, unggah file, atau tekan Ctrl+V / Cmd+V
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Format PNG / JPG / WebP · Mendukung 1–4 gambar sekaligus (mis. Slide 1–3 produk
                  atau variasi poster) · Otomatis dikompresi agar cepat dianalisis.
                </p>
              </div>
            </div>
            <div className="shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  void addFiles(files);
                }}
              />
              <button
                type="button"
                disabled={isAuditing || posterImages.length >= 4}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#EAF4F0] border border-[#DDD4C7] rounded-lg disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5 text-[#1A7A62]" />
                <span>Pilih Gambar ({posterImages.length}/4)</span>
              </button>
            </div>
          </div>

          {posterImages.length > 0 && (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {posterImages.map((img, idx) => (
                <div
                  key={img.id}
                  className="relative rounded-xl border border-[#DDD4C7] bg-white overflow-hidden shadow-xs"
                >
                  <img
                    src={img.dataUrl}
                    alt={img.label}
                    className="h-36 w-full object-contain bg-slate-100"
                  />
                  <div className="px-2.5 py-1.5 flex items-center justify-between gap-1 text-[10px] text-[#475569] border-t border-[#EFE9DF]">
                    <span className="truncate font-semibold">
                      {idx + 1}. {img.label}
                    </span>
                    <span className="font-mono text-[#94A3B8] shrink-0">{img.sizeKb}KB</span>
                  </div>
                  <button
                    type="button"
                    disabled={isAuditing}
                    onClick={() =>
                      setPosterImages((prev) => prev.filter((item) => item.id !== img.id))
                    }
                    aria-label="Hapus gambar poster"
                    className="absolute top-1.5 right-1.5 rounded-full bg-slate-900/75 p-1 text-white hover:bg-rose-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Target Segment Selector + Optional Context Note */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-[#162A47]">
            Target Segmen Poster (Opsional — untuk deteksi Tabrakan Segmen 1 Poster = 1 Segmen)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {SEGMENT_OPTIONS.map((opt) => {
              const active = targetSegment === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAuditing}
                  onClick={() => setTargetSegment(opt.id)}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#162A47] bg-[#162A47] text-white'
                      : 'border-[#DDD4C7] bg-white text-[#162A47] hover:bg-[#FAF6F0]'
                  }`}
                >
                  <div className="text-xs font-bold leading-snug">{opt.label}</div>
                  <div
                    className={`mt-0.5 text-[10px] leading-snug ${
                      active ? 'text-slate-300' : 'text-[#64748B]'
                    }`}
                  >
                    {opt.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <input
            type="text"
            disabled={isAuditing}
            value={posterContextNote}
            onChange={(e) => setPosterContextNote(e.target.value)}
            maxLength={500}
            placeholder="Catatan tambahan opsional (mis. ini poster slide 1 Shopee, harga 250ml Rp45rb / 500ml Rp78rb, nomor BPOM resmi sudah ada)"
            className="flex-1 h-10 px-3.5 text-xs bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg text-[#162A47] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#1A7A62] focus:outline-none"
          />
          <button
            type="button"
            disabled={posterImages.length === 0 || isAuditing}
            onClick={handleRunAudit}
            className="inline-flex items-center justify-center gap-2 h-10 px-5 text-xs font-bold text-white bg-[#E87D1E] hover:bg-[#D26D14] disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 transition-colors"
          >
            {isAuditing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mengaudit Poster &amp; Silent Selling...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#FEF08A]" />
                <span>Uji Silent Selling Poster Sekarang</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-3 flex items-start gap-2 text-xs text-rose-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Audit Result Dossier */}
      {result && (
        <div className="space-y-5">
          {/* Dual Scorecards: Aesthetics vs Silent Selling VP */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-2.5 ${scoreTone(result.aestheticsScore).ring}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                  <Palette className="w-4 h-4 text-indigo-600" />
                  Skor Estetika &amp; Kerapian Desain
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-sm font-extrabold tabular-nums ${scoreTone(result.aestheticsScore).badge}`}
                >
                  {result.aestheticsScore}/100
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden">
                <div
                  className={`h-full rounded-full ${scoreTone(result.aestheticsScore).bar}`}
                  style={{ width: `${result.aestheticsScore}%` }}
                />
              </div>
              <p className="text-xs leading-relaxed text-[#334155]">
                Evaluasi pencahayaan, komposisi foto, kontras warna &amp; keterbacaan tipografi (
                {result.analyzedImagesCount} gambar dianalisis · Segmen: {result.targetSegmentLabel}).
              </p>
            </div>

            <div
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-2.5 ${scoreTone(result.silentSellingScore).ring}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                  <Target className="w-4 h-4 text-[#E87D1E]" />
                  Skor Kekuatan VP / Silent Selling
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-sm font-extrabold tabular-nums ${scoreTone(result.silentSellingScore).badge}`}
                >
                  {result.silentSellingScore}/100
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden">
                <div
                  className={`h-full rounded-full ${scoreTone(result.silentSellingScore).bar}`}
                  style={{ width: `${result.silentSellingScore}%` }}
                />
              </div>
              <p className="text-xs leading-relaxed text-[#334155]">
                Seberapa kuat poster menjual Value Proposition dalam 3 detik pertama tanpa perlu
                penjelasan panjang dari admin.
              </p>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-[#E6DFD5] bg-[#162A47] text-white p-5 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#F59E3F]">
                Diagnosis Eksekutif 3 Detik Pertama
              </div>
              <p className="text-xs leading-relaxed text-slate-100">{result.executiveVerdict}</p>
              <div className="pt-1 flex flex-wrap gap-2">
                {onCreateVisualStudioPoster && (
                  <button
                    type="button"
                    onClick={() => onCreateVisualStudioPoster(result)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#E87D1E] hover:bg-[#D26D14] px-3 py-1.5 text-xs font-bold text-white transition-colors"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Buat Ulang di Visual Studio (Poster 4:5)</span>
                  </button>
                )}
                {onSendCopyToQueue && (
                  <button
                    type="button"
                    onClick={() => onSendCopyToQueue(result)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim Copy ke Queue / Ads</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Alerts: Missing Brand Brain Gold, Segment Collision, Compliance Warning */}
          {(result.missingBrandBrainGold.length > 0 ||
            result.fivePillars.segmentCollision.hasCollision ||
            result.fivePillars.trustSignalsAndCompliance.complianceRisk) && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {result.missingBrandBrainGold.length > 0 && (
                <div className="lg:col-span-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>
                      Keunggulan Emas Brand Brain / Label Produk yang Lupa Ditampilkan di Poster
                    </span>
                  </div>
                  <ul className="space-y-1 text-xs text-amber-950 list-disc pl-4">
                    {result.missingBrandBrainGold.map((gold, idx) => (
                      <li key={idx}>{gold}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-3">
                {result.fivePillars.segmentCollision.hasCollision && (
                  <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 space-y-1.5 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-rose-800">
                      <Layers className="w-4 h-4" />
                      <span>Tabrakan Segmen Terdeteksi (1 Poster = 1 Segmen)</span>
                    </div>
                    <p className="text-rose-900 leading-relaxed">
                      {result.fivePillars.segmentCollision.splitRecommendation ||
                        'Pecah poster menjadi dua versi terpisah (mis. Poster Retail vs Poster B2B/Grosir) agar pesan tidak membingungkan pembeli.'}
                    </p>
                  </div>
                )}

                {result.fivePillars.trustSignalsAndCompliance.complianceRisk && (
                  <div className="rounded-2xl border border-rose-300 bg-rose-50/90 p-4 space-y-1.5 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-rose-800">
                      <ShieldAlert className="w-4 h-4" />
                      <span>Peringatan Etika Klaim / Guardrail BPOM</span>
                    </div>
                    <p className="text-rose-900 leading-relaxed">
                      {result.fivePillars.trustSignalsAndCompliance.diagnosis}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3 Alat Uji Value Proposition untuk Poster */}
          <div className="rounded-2xl border border-indigo-200 bg-white p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#162A47]">
                Hasil 3 Alat Uji Value Proposition (Poster Silent Selling)
              </h3>
              {(() => {
                const overallVerdict = computeOverallVpVerdict(result.threeTestsCheck);
                const overall = verdictBadgeStyles(overallVerdict);
                return (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-bold ${overall.bg} ${overall.text} ${overall.border}`}
                  >
                    {overall.icon}
                    Vonis Poster: {overallVerdict}
                  </span>
                );
              })()}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  title: '1. Uji "Lalu Kenapa?" (So What?)',
                  data: result.threeTestsCheck.soWhat,
                },
                {
                  title: '2. Uji "Bisa Dibantah?" (Angka & Bukti Fisik)',
                  data: result.threeTestsCheck.canBeDisputed,
                },
                {
                  title: '3. Uji "Bisa Ditiru Pesaing?" (Tutup Logo)',
                  data: result.threeTestsCheck.canCompetitorCopy,
                },
              ].map((t) => {
                const st = verdictBadgeStyles(t.data.verdict);
                return (
                  <div
                    key={t.title}
                    className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${st.border} ${st.bg}/45`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#162A47]">{t.title}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${st.bg} ${st.text}`}
                      >
                        {st.icon}
                        {t.data.verdict}
                      </span>
                    </div>
                    <p className="text-[#334155] leading-relaxed">{t.data.reason}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5 Pillars Audit Breakdown */}
          <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-bold text-[#162A47]">
              Rincian Audit 5 Pilar Visual Value Proposition
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {fivePillarCards.map((pillar) => {
                const badge = verdictBadgeStyles(pillar.item.status);
                return (
                  <div
                    key={pillar.title}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${badge.bg} ${badge.text}`}
                      >
                        {pillar.item.status}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${scoreTone(pillar.item.score).badge}`}
                      >
                        {pillar.item.score}/100
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#162A47] leading-snug">
                      {pillar.title}
                    </div>
                    <p className="text-[11px] text-[#475569] leading-relaxed">
                      {pillar.item.diagnosis}
                    </p>
                    <div className="border-t border-slate-200 pt-2 text-[11px] font-medium text-[#1A7A62] leading-relaxed">
                      <strong>Aksi:</strong> {pillar.item.fix}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Designer Revision Kit (Before -> After Tanpa Foto Ulang) */}
          <div className="rounded-2xl border border-[#CBE0D6] bg-[#F6FAF8] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#162A47]">
                  Paket Revisi Siap Pakai untuk Desainer (Tanpa Perlu Foto Ulang Produk)
                </h3>
                <p className="text-xs text-[#475569]">
                  Salin teks pengganti di bawah atau klik tombol buat ulang 4:5 di Visual Studio.
                </p>
              </div>
              {onCreateVisualStudioPoster && (
                <button
                  type="button"
                  onClick={() => onCreateVisualStudioPoster(result)}
                  className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg"
                >
                  <Wand2 className="w-3.5 h-3.5 text-[#FEF08A]" />
                  <span>Buat Ulang di Visual Studio (Poster 4:5)</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {/* Headline Options + Subheadline */}
              <div className="rounded-xl border border-[#DCE9E3] bg-white p-4 space-y-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#1A7A62]">
                    2–3 Opsi Headline Baru (Hook 3 Detik)
                  </div>
                  <div className="mt-2 space-y-2">
                    {result.designerRevisionKit.headlineOptions.map((hl, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs font-bold text-[#162A47]"
                      >
                        <span>
                          {idx + 1}. {hl}
                        </span>
                        <button
                          type="button"
                          onClick={() => copySnippet(`hl-${idx}`, `Headline #${idx + 1}`, hl)}
                          className="shrink-0 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:text-indigo-700"
                        >
                          {copiedKey === `hl-${idx}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Sub-Headline Bukti Terukur
                  </div>
                  <p className="mt-1 rounded-lg border border-indigo-100 bg-indigo-50/40 p-2.5 text-xs font-medium text-[#162A47]">
                    {result.designerRevisionKit.subheadlineProof}
                  </p>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Footer CTA &amp; Arah Pembelian
                  </div>
                  <p className="mt-1 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5 text-xs font-semibold text-emerald-950">
                    {result.designerRevisionKit.footerCtaCopy}
                  </p>
                </div>
              </div>

              {/* Price Badges & Trust Badges */}
              <div className="rounded-xl border border-[#DCE9E3] bg-white p-4 space-y-3 text-xs">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#E87D1E]">
                    Label Harga &amp; Badge Hitung per Pemakaian
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {result.designerRevisionKit.priceAndCostPerUseBadges.map((badge, i) => (
                      <span
                        key={i}
                        className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-950"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#1A7A62]">
                    Badge Trust &amp; Legalitas Pengganti (Anti-Abstrak)
                  </div>
                  <ul className="mt-1.5 space-y-1 text-[#334155]">
                    {result.designerRevisionKit.trustSignalReplacements.map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Before -> After Summary Table */}
            {result.designerRevisionKit.beforeAfterSummary.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-[#DCE9E3] bg-white">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF6F0] border-b border-[#E6DFD5] text-[#162A47]">
                      <th className="py-2 px-3 font-bold">Elemen Poster</th>
                      <th className="py-2 px-3 font-bold text-rose-700">Before (Saat Ini)</th>
                      <th className="py-2 px-3 font-bold text-emerald-700">After (Revisi Tajam)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.designerRevisionKit.beforeAfterSummary.map((row, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="py-2 px-3 font-semibold text-[#162A47] whitespace-nowrap">
                          {row.element}
                        </td>
                        <td className="py-2 px-3 text-rose-800">{row.before}</td>
                        <td className="py-2 px-3 text-emerald-900 font-medium">{row.after}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Synced Copy Draft (Caption + WA Follow-Up + Ads Hook) */}
          <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#1A7A62]" />
                <h3 className="text-sm font-bold text-[#162A47]">
                  Draf Copy Pendamping Selaras Poster (Caption · Chat WA · Ads Hook)
                </h3>
              </div>
              {onSendCopyToQueue && (
                <button
                  type="button"
                  onClick={() => onSendCopyToQueue(result)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg"
                >
                  <Send className="w-3.5 h-3.5 text-[#F59E3F]" />
                  <span>Simpan ke Content Queue / Ads</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {[
                {
                  key: 'caption',
                  title: 'Caption Sosial Media',
                  text: result.syncCopyDraft.captionDraft,
                },
                {
                  key: 'wa',
                  title: 'Skrip Follow-Up Chat WA',
                  text: result.syncCopyDraft.whatsappFollowupScript,
                },
                {
                  key: 'ads',
                  title: 'Angle Hook Iklan (Meta / TikTok Ads)',
                  text: result.syncCopyDraft.adsHookAngle,
                },
              ].map((block) => (
                <div
                  key={block.key}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#162A47]">{block.title}</span>
                    <button
                      type="button"
                      onClick={() => copySnippet(block.key, block.title, block.text)}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:text-indigo-700"
                    >
                      {copiedKey === block.key ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      Salin
                    </button>
                  </div>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[#334155]">
                    {block.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
