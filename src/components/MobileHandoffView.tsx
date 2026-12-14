import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  LogIn,
  Share2,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  downloadHandoffZipBundle,
  extractCleanCaptionForCopy,
  extractHandoffImages,
  extractHandoffStickers,
  isStoryQueueItem,
  markHandoffQueueItemPublished,
  subscribeHandoffQueueItem,
  type HandoffImageAsset,
  type ParsedMobileHandoffTarget,
} from '../lib/mobileHandoff';
import type { ContentQueueItem } from '../shared/marketingTypes';

interface MobileHandoffViewProps {
  target: ParsedMobileHandoffTarget;
  isSignedIn: boolean;
  isVerified: boolean;
  userEmail: string | null;
  isAuthBusy: boolean;
  onSignIn: () => void;
  onSignInRedirect: () => void;
  onExitHandoff: () => void;
}

export function MobileHandoffView({
  target,
  isSignedIn,
  isVerified,
  userEmail,
  isAuthBusy,
  onSignIn,
  onSignInRedirect,
  onExitHandoff,
}: MobileHandoffViewProps) {
  const [item, setItem] = useState<ContentQueueItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [sharingAll, setSharingAll] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }

  useEffect(() => {
    if (!isSignedIn || !isVerified) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const unsub = subscribeHandoffQueueItem(
      target.workspaceId,
      target.itemId,
      (incoming) => {
        setItem(incoming);
        setLoading(false);
        if (!incoming) {
          setErrorMsg('Item konten tidak ditemukan atau sudah dihapus dari Content Queue.');
        }
      },
      (err) => {
        setLoading(false);
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('permission-denied')) {
          setErrorMsg(
            `Akun ${userEmail || 'ini'} tidak memiliki akses ke workspace tersebut. Pastikan login dengan akun Google yang sama seperti di laptop.`
          );
        } else {
          setErrorMsg('Gagal memuat paket konten dari Cloud. Periksa koneksi internet Anda.');
        }
      }
    );
    return () => unsub();
  }, [isSignedIn, isVerified, target.workspaceId, target.itemId, userEmail]);

  const images = useMemo(() => (item ? extractHandoffImages(item) : []), [item]);
  const stickers = useMemo(() => (item ? extractHandoffStickers(item) : []), [item]);
  const cleanCaption = useMemo(() => (item ? extractCleanCaptionForCopy(item) : ''), [item]);
  const isStory = useMemo(() => (item ? isStoryQueueItem(item) : false), [item]);

  async function copyText(key: string, text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(`${label} berhasil disalin — siap tempel di Instagram!`);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast('Gagal menyalin otomatis. Tahan teks untuk menyalin manual.');
    }
  }

  async function handleDownloadSingleImage(img: HandoffImageAsset) {
    try {
      const res = await fetch(img.url);
      if (!res.ok) throw new Error('HTTP error');
      const blob = await res.blob();
      const file = new File([blob], img.filename, { type: blob.type || 'image/jpeg' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `${item?.title || 'MARKETEAM'} — ${img.label}`,
        });
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = img.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      showToast(`${img.label} berhasil diunduh.`);
    } catch {
      window.open(img.url, '_blank', 'noopener,noreferrer');
    }
  }

  async function handleShareOrSaveAll() {
    if (images.length === 0) return;
    setSharingAll(true);
    try {
      const files: File[] = [];
      for (const img of images) {
        const res = await fetch(img.url);
        if (!res.ok) continue;
        const blob = await res.blob();
        files.push(new File([blob], img.filename, { type: blob.type || 'image/jpeg' }));
      }
      if (files.length === 0) {
        showToast('Gambar belum dapat diakses. Coba simpan satu per satu.');
        return;
      }
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files })
      ) {
        await navigator.share({
          files,
          title: item?.title || 'Paket Upload MARKETEAM',
          text: isStory ? 'Paket IG Story 9:16 dari MARKETEAM' : cleanCaption.slice(0, 200),
        });
        showToast(`${files.length} gambar dikirim ke menu Share / Galeri HP!`);
        return;
      }
      // Desktop / browser without multi-file Web Share fallback: download ZIP
      if (item) {
        const count = await downloadHandoffZipBundle(item);
        showToast(`Paket .ZIP (${count} gambar + teks) berhasil diunduh.`);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      showToast('Gunakan tombol Simpan pada masing-masing gambar atau Unduh .ZIP.');
    } finally {
      setSharingAll(false);
    }
  }

  async function handleDownloadZip() {
    if (!item) return;
    setZipLoading(true);
    try {
      const count = await downloadHandoffZipBundle(item);
      showToast(`File .ZIP (${count} gambar + teks) berhasil diunduh.`);
    } catch {
      showToast('Gagal mengunduh file .ZIP.');
    } finally {
      setZipLoading(false);
    }
  }

  async function handleMarkPublished() {
    if (!item || item.status === 'Published') return;
    setPublishing(true);
    try {
      await markHandoffQueueItemPublished(target.workspaceId, target.itemId);
      showToast('Mantap! Status konten diperbarui ke Published di seluruh perangkat.');
    } catch {
      showToast('Gagal memperbarui status. Pastikan akun Anda punya izin Editor/Pemilik.');
    } finally {
      setPublishing(false);
    }
  }

  if (!isSignedIn || !isVerified) {
    return (
      <div className="min-h-dvh bg-[#FAF6F0] flex flex-col items-center justify-center p-5 text-[#162A47]">
        <div className="w-full max-w-sm bg-white border border-[#E6DFD5] rounded-2xl p-6 shadow-lg text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#162A47] flex items-center justify-center">
            <Smartphone className="w-6 h-6 text-[#5EEAD4]" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#162A47]">Paket Upload HP · MARKETEAM</h1>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Masuk dengan akun Google yang sama seperti di laptop untuk mengunduh gambar, menyalin stiker/caption, dan menandai konten <strong>Published</strong>.
            </p>
          </div>
          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={isAuthBusy}
              onClick={onSignIn}
              className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-bold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-xl disabled:opacity-60"
            >
              {isAuthBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              <span>Masuk dengan Google</span>
            </button>
            <button
              type="button"
              disabled={isAuthBusy}
              onClick={onSignInRedirect}
              className="w-full h-9 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#D8CFC2] rounded-xl"
            >
              Alternatif Login Redirect (Jika Popup Diblokir)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#FAF6F0] text-[#162A47] pb-28">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#162A47] text-white px-4 py-3 flex items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#1A7A62] flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4 text-[#CCFBF1]" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#5EEAD4]">
              Paket Upload HP · {item?.brandName || 'MARKETEAM'}
            </p>
            <h1 className="text-sm font-bold truncate">
              {item?.title || 'Memuat paket konten...'}
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={onExitHandoff}
          className="inline-flex items-center gap-1 h-8 px-2.5 text-[11px] font-semibold bg-white/10 hover:bg-white/20 rounded-lg shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>App</span>
        </button>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 inset-x-4 z-40 max-w-md mx-auto bg-[#162A47] text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-white/15 text-center">
          {toast}
        </div>
      )}

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {loading && (
          <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-[#E87D1E]" />
            <span className="text-xs font-semibold">Mengambil gambar &amp; caption dari Cloud...</span>
          </div>
        )}

        {!loading && errorMsg && (
          <div className="bg-white border border-red-200 rounded-2xl p-5 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
            <p className="text-sm font-bold text-red-800">Tidak Dapat Memuat Paket</p>
            <p className="text-xs text-slate-600 leading-relaxed">{errorMsg}</p>
            <button
              type="button"
              onClick={onExitHandoff}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#162A47] rounded-xl"
            >
              <span>Buka MARKETEAM Penuh</span>
            </button>
          </div>
        )}

        {!loading && item && (
          <>
            {/* Status & Quick Meta */}
            <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 space-y-2 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-[#F5F3FF] text-[#5B21B6] border border-[#DDD6FE]">
                  {isStory ? 'Instagram Story (9:16)' : `${item.channel} · ${item.contentType}`}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold rounded-md ${
                    item.status === 'Published'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {item.status}
                </span>
              </div>
              <h2 className="text-base font-bold text-[#162A47] leading-snug">{item.title}</h2>
              {item.scheduledFor && (
                <p className="text-[11px] text-slate-500">
                  Jadwal target: <strong>{item.scheduledFor.replace('T', ' ')} WIB</strong>
                </p>
              )}
            </div>

            {/* Images Section */}
            <section className="bg-white border border-[#E6DFD5] rounded-2xl p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#162A47]">
                  1. Simpan Gambar ke Galeri ({images.length})
                </h3>
                {images.length > 0 && (
                  <button
                    type="button"
                    disabled={zipLoading}
                    onClick={() => void handleDownloadZip()}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1A7A62]"
                  >
                    {zipLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Archive className="w-3 h-3" />}
                    <span>.ZIP</span>
                  </button>
                )}
              </div>

              {images.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                  Belum ada gambar yang disimpan ke Cloud untuk konten ini. Di laptop, buka <strong>Visual Studio</strong> lalu klik <strong>Simpan Cover &amp; Semua Slide ke Queue</strong> — halaman HP ini akan otomatis terupdate!
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={sharingAll}
                    onClick={() => void handleShareOrSaveAll()}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-xl shadow-xs disabled:opacity-60"
                  >
                    {sharingAll ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Menyiapkan {images.length} gambar...</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4" />
                        <span>Share / Simpan Semua ({images.length} Gambar) ke HP</span>
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    {images.map((img) => (
                      <div
                        key={img.filename}
                        className="rounded-xl overflow-hidden border border-[#E6DFD5] bg-[#FAF6F0] flex flex-col"
                      >
                        <div className={`${isStory ? 'aspect-[9/16]' : 'aspect-[4/5]'} bg-slate-100 overflow-hidden`}>
                          <img
                            src={img.url}
                            alt={img.label}
                            className="w-full h-full object-cover block"
                          />
                        </div>
                        <div className="p-2 flex items-center justify-between gap-1 bg-white">
                          <span className="text-[11px] font-bold text-[#162A47] truncate">
                            {img.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleDownloadSingleImage(img)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-white bg-[#162A47] rounded-md shrink-0"
                          >
                            <Download className="w-3 h-3" />
                            <span>Simpan</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* Native IG Stickers Section (for IG Story) */}
            {stickers.length > 0 && (
              <section className="bg-white border border-[#E6DFD5] rounded-2xl p-4 space-y-2.5 shadow-2xs">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#E87D1E]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#162A47]">
                    2. Salin Teks Stiker Native IG (1-Tap)
                  </h3>
                </div>
                <div className="space-y-2">
                  {stickers.map((st) => {
                    const key = `sticker-${st.frameNumber}`;
                    return (
                      <div
                        key={key}
                        className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                            Frame 0{st.frameNumber} · {st.headline}
                          </p>
                          <p className="text-xs font-medium text-amber-950 mt-0.5 leading-snug">
                            {st.stickerHint}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(key, st.stickerHint, `Stiker Frame 0${st.frameNumber}`)
                          }
                          className="inline-flex items-center gap-1 h-8 px-2.5 text-[11px] font-bold text-amber-950 bg-white border border-amber-300 rounded-lg shrink-0"
                        >
                          {copiedKey === key ? (
                            <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedKey === key ? 'OK' : 'Salin'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Caption / Copy Section */}
            <section className="bg-white border border-[#E6DFD5] rounded-2xl p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#162A47]">
                  {stickers.length > 0 ? '3.' : '2.'} Salin Caption / Naskah
                </h3>
                <button
                  type="button"
                  onClick={() => void copyText('caption', cleanCaption, 'Caption')}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-bold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg"
                >
                  {copiedKey === 'caption' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'caption' ? 'Tersalin!' : 'Salin Semua Teks'}</span>
                </button>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] text-xs text-slate-700 whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto select-all">
                {cleanCaption}
              </div>
              {item.videoUrl && (
                <a
                  href={item.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1A7A62]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka / Unduh File Video Reels</span>
                </a>
              )}
            </section>
          </>
        )}
      </main>

      {/* Sticky Bottom Action Bar */}
      {!loading && item && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-[#E6DFD5] px-4 py-3 shadow-lg">
          <div className="max-w-lg mx-auto flex items-center gap-2.5">
            {item.status === 'Published' ? (
              <div className="flex-1 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Sudah Ditandai Published ✓</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={publishing}
                onClick={() => void handleMarkPublished()}
                className="flex-1 h-11 inline-flex items-center justify-center gap-2 text-sm font-bold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-xl shadow-sm disabled:opacity-60"
              >
                {publishing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[#5EEAD4]" />
                )}
                <span>Tandai Sudah Published</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
