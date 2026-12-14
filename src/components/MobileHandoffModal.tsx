import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  ExternalLink,
  Loader2,
  QrCode,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import {
  buildMobileHandoffUrl,
  downloadHandoffZipBundle,
  extractCleanCaptionForCopy,
  extractHandoffImages,
  extractHandoffStickers,
  isStoryQueueItem,
} from '../lib/mobileHandoff';
import type { ContentQueueItem } from '../shared/marketingTypes';

interface MobileHandoffModalProps {
  item: ContentQueueItem;
  workspaceId: string | null;
  hasUnsavedVisualChanges?: boolean;
  isUploadingVisuals?: boolean;
  onSyncVisualsToCloud?: () => Promise<void>;
  onMarkPublished?: (item: ContentQueueItem) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

export function MobileHandoffModal({
  item,
  workspaceId,
  hasUnsavedVisualChanges = false,
  isUploadingVisuals = false,
  onSyncVisualsToCloud,
  onMarkPublished,
  onNotify,
  onClose,
}: MobileHandoffModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const images = useMemo(() => extractHandoffImages(item), [item]);
  const stickers = useMemo(() => extractHandoffStickers(item), [item]);
  const cleanCaption = useMemo(() => extractCleanCaptionForCopy(item), [item]);
  const isStory = useMemo(() => isStoryQueueItem(item), [item]);

  const handoffUrl = useMemo(
    () => (workspaceId ? buildMobileHandoffUrl(workspaceId, item.id) : null),
    [workspaceId, item.id]
  );

  useEffect(() => {
    if (!handoffUrl) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    void QRCode.toDataURL(handoffUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#162A47',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [handoffUrl]);

  async function handleCopyLink() {
    if (!handoffUrl) return;
    try {
      await navigator.clipboard.writeText(handoffUrl);
      setCopiedLink(true);
      onNotify('Link Paket Upload HP berhasil disalin.');
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      onNotify('Gagal menyalin link. Silakan salin manual dari kotak tautan.');
    }
  }

  async function handleCopyCaption() {
    try {
      await navigator.clipboard.writeText(cleanCaption);
      setCopiedCaption(true);
      onNotify('Caption / naskah siap tempel berhasil disalin.');
      window.setTimeout(() => setCopiedCaption(false), 1800);
    } catch {
      onNotify('Gagal menyalin caption.');
    }
  }

  async function handleDownloadZip() {
    setZipLoading(true);
    try {
      const count = await downloadHandoffZipBundle(item);
      onNotify(
        count > 0
          ? `Paket .ZIP (${count} gambar + catatan caption & stiker) berhasil diunduh.`
          : 'Paket .ZIP berisi catatan caption & stiker berhasil diunduh.'
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal membuat file ZIP paket upload.'
      );
    } finally {
      setZipLoading(false);
    }
  }

  async function handleEnsureCloudSync() {
    if (!onSyncVisualsToCloud) return;
    setSyncError(null);
    try {
      await onSyncVisualsToCloud();
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar terbaru ke Cloud.'
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-[2px] p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-handoff-modal-title"
    >
      <div className="bg-white border border-[#E6DFD5] rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="bg-[#162A47] px-4 py-3.5 sm:px-6 sm:py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1A7A62] border border-[#5EEAD4]/40 flex items-center justify-center shrink-0 mt-0.5">
              <QrCode className="w-4.5 h-4.5 text-[#CCFBF1]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="mobile-handoff-modal-title"
                  className="text-base sm:text-lg font-bold text-white leading-tight"
                >
                  Paket Upload HP (Mobile Handoff)
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-white/15 text-[#CCFBF1]">
                  {isStory ? 'IG Story 9:16' : images.length > 1 ? `${images.length} Slide` : item.channel}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                {item.brandName} · {item.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal Mobile Handoff"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#FAF6F0]/60">
          {/* Unsaved Visuals Warning */}
          {(hasUnsavedVisualChanges || images.length === 0) && onSyncVisualsToCloud && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    {images.length === 0
                      ? 'Slide / poster belum diunggah ke Cloud untuk dibuka di HP'
                      : 'Ada perubahan visual terbaru yang belum tersimpan ke Cloud'}
                  </p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Klik tombol di samping agar seluruh gambar terbaru langsung muncul saat QR di-scan dari HP.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isUploadingVisuals}
                onClick={() => void handleEnsureCloudSync()}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-bold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg shrink-0 disabled:opacity-60 whitespace-nowrap"
              >
                {isUploadingVisuals ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengunggah...</span>
                  </>
                ) : (
                  <>
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>Sinkronkan Gambar ke HP</span>
                  </>
                )}
              </button>
            </div>
          )}

          {syncError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {syncError}
            </div>
          )}

          {/* QR + Quick Actions Card */}
          <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-5 flex flex-col items-center justify-center">
              {handoffUrl && qrDataUrl ? (
                <div className="p-3 bg-white border-2 border-[#162A47]/15 rounded-2xl shadow-xs">
                  <img
                    src={qrDataUrl}
                    alt="QR Code Paket Upload HP"
                    className="w-44 h-44 sm:w-48 sm:h-48 block rounded-lg"
                  />
                </div>
              ) : (
                <div className="w-44 h-44 rounded-2xl bg-[#FAF6F0] border border-dashed border-[#D8CFC2] flex flex-col items-center justify-center p-4 text-center gap-2">
                  <Smartphone className="w-7 h-7 text-slate-400" />
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Masuk dengan Google (Cloud Sync) agar QR Code bisa dibuka langsung di HP Anda.
                  </p>
                </div>
              )}
              <span className="mt-2 text-[11px] font-semibold text-slate-500 text-center">
                Arahkan kamera HP untuk langsung buka
              </span>
            </div>

            <div className="sm:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                    item.status === 'Published'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-[#162A47]'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  Status: {item.status}
                </span>
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#FAF6F0] text-[#475569] border border-[#E6DFD5]">
                  {images.length} Gambar Cloud Siap
                </span>
                {stickers.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    {stickers.length} Catatan Stiker IG
                  </span>
                )}
              </div>

              <ol className="space-y-1.5 text-xs text-slate-600 list-decimal list-inside">
                <li>
                  <strong>Scan QR dari kamera HP</strong> (pastikan login akun Google yang sama di browser HP).
                </li>
                <li>
                  Tap <strong>Simpan / Share Semua ke Galeri</strong>, lalu tempel stiker native IG &amp; caption 1-tap.
                </li>
                <li>
                  Tap <strong>Tandai Published</strong> di HP — status di laptop otomatis ikut berubah!
                </li>
              </ol>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {handoffUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleCopyLink()}
                      className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-bold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg transition-colors"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-[#5EEAD4]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? 'Link Tersalin' : 'Salin Link HP'}</span>
                    </button>
                    <a
                      href={handoffUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DB] border border-[#D8CFC2] rounded-lg transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Preview Layar HP</span>
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Visual Thumbnails Strip */}
          {images.length > 0 && (
            <div className="bg-white border border-[#E6DFD5] rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#162A47]">
                  Pratinjau Aset Visual yang Akan Muncul di HP ({images.length})
                </span>
                <button
                  type="button"
                  disabled={zipLoading}
                  onClick={() => void handleDownloadZip()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-[11px] font-bold text-[#14634F] bg-[#E6F4F0] hover:bg-[#D5ECE6] border border-[#1A7A62]/30 rounded-lg disabled:opacity-60"
                >
                  {zipLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                  <span>Unduh Paket .ZIP ({images.length} Gambar + Teks)</span>
                </button>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {images.map((img) => (
                  <div
                    key={img.filename}
                    className="rounded-lg overflow-hidden border border-[#E6DFD5] bg-[#FAF6F0] flex flex-col"
                  >
                    <div className={`${isStory ? 'aspect-[9/16]' : 'aspect-[4/5]'} bg-slate-100 overflow-hidden`}>
                      <img
                        src={img.url}
                        alt={img.label}
                        className="w-full h-full object-cover block"
                      />
                    </div>
                    <span className="text-[10px] font-bold text-center py-1 text-[#162A47] truncate px-1">
                      {img.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Copy Caption & Stickers */}
          <div className="bg-white border border-[#E6DFD5] rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                <Sparkles className="w-3.5 h-3.5 text-[#E87D1E]" />
                <span>Ringkasan Caption &amp; Stiker yang Ikut Terkirim</span>
              </span>
              <button
                type="button"
                onClick={() => void handleCopyCaption()}
                className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DB] border border-[#DDD4C7] rounded-md"
              >
                {copiedCaption ? <Check className="w-3 h-3 text-[#1A7A62]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCaption ? 'Tersalin' : 'Salin Caption'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-600 line-clamp-3 whitespace-pre-line leading-relaxed bg-[#FAF6F0]/70 p-2.5 rounded-lg border border-[#EFE7DB]">
              {cleanCaption}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-white border-t border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 text-xs font-semibold text-slate-600 hover:text-[#162A47] bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Tutup
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={zipLoading}
              onClick={() => void handleDownloadZip()}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DB] border border-[#D8CFC2] rounded-lg disabled:opacity-60"
            >
              {zipLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5 text-[#1A7A62]" />}
              <span>Unduh .ZIP</span>
            </button>
            {onMarkPublished && item.status !== 'Published' && (
              <button
                type="button"
                onClick={() => {
                  onMarkPublished(item);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Tandai Sudah Published</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
