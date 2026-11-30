import { Download, Laptop, Share, Smartphone, Tablet, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'drawer';
  onInstalled?: () => void;
}

export function PWAInstallButton({
  variant = 'header',
  onInstalled,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Automatically hide once running in installed standalone mode
  if (isInstalled) {
    return null;
  }

  async function handleClick() {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onInstalled?.();
      }
      return;
    }
    setShowGuideModal(true);
  }

  const buttonClass =
    variant === 'drawer'
      ? 'w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold bg-[#1A7A62] hover:bg-[#14634F] text-white transition-colors'
      : 'inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-lg bg-[#243E63] hover:bg-[#2E4F7D] text-white border border-[#36598A] transition-colors whitespace-nowrap shrink-0';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClass}
        title="Install Marketeam AI ke PC, Laptop, Tablet, atau HP"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        {variant === 'drawer' ? (
          <span>Install Aplikasi (PWA)</span>
        ) : (
          <span>
            Install<span className="hidden sm:inline"> App</span>
          </span>
        )}
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#162A47]/65 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white text-[#162A47] border border-[#E6DFD5] shadow-2xl p-5 sm:p-6 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="pwa-install-guide-title"
                  className="font-display text-base font-bold text-[#162A47]"
                >
                  Install Marketeam AI di Perangkat Anda
                </h3>
                <p className="mt-1 text-xs text-[#64748B]">
                  Bisa di-install seperti aplikasi native di PC, Laptop, Tablet, dan HP (mendukung layar portrait &amp; landscape auto-rotate).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Tutup panduan install"
                className="p-1.5 -mr-1.5 -mt-1 rounded-lg text-[#64748B] hover:text-[#162A47] hover:bg-[#F7F3EC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#334155]">
              {isIOS ? (
                <div className="rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-[#162A47]">
                    <Smartphone className="w-4 h-4 text-[#E87D1E]" />
                    <span>iPhone / iPad (Safari)</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                    <li>
                      Ketuk tombol <strong className="text-[#162A47]">Share</strong>{' '}
                      <Share className="inline w-3.5 h-3.5 align-text-bottom text-[#162A47]" /> di bilah browser Safari.
                    </li>
                    <li>
                      Gulir ke bawah lalu pilih{' '}
                      <strong className="text-[#162A47]">Add to Home Screen</strong> (Tambahkan ke Layar Utama).
                    </li>
                    <li>
                      Ketuk <strong className="text-[#162A47]">Add / Tambah</strong> — ikon Marketeam AI akan muncul di layar utama.
                    </li>
                  </ol>
                </div>
              ) : isAndroid ? (
                <div className="rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-[#162A47]">
                    <Tablet className="w-4 h-4 text-[#1A7A62]" />
                    <span>Android HP / Tablet (Chrome / Edge)</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                    <li>
                      Buka alamat aplikasi langsung di browser <strong className="text-[#162A47]">Google Chrome</strong>.
                    </li>
                    <li>
                      Ketuk menu titik tiga (<strong className="text-[#162A47]">⋮</strong>) di pojok kanan atas.
                    </li>
                    <li>
                      Pilih <strong className="text-[#162A47]">Install app</strong> atau{' '}
                      <strong className="text-[#162A47]">Add to Home screen</strong>, lalu konfirmasi Install.
                    </li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2 font-semibold text-[#162A47]">
                      <Laptop className="w-4 h-4 text-[#162A47]" />
                      <span>PC &amp; Laptop (Chrome / Microsoft Edge / Safari Mac)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                      <li>
                        Buka URL langsung aplikasi (mis. <strong className="text-[#162A47]">obeemarketeamai.vercel.app</strong>) di tab browser.
                      </li>
                      <li>
                        Klik ikon <strong className="text-[#162A47]">Install (layar + panah bawah)</strong> di ujung kanan address bar Chrome/Edge, atau menu <strong className="text-[#162A47]">File → Add to Dock</strong> di Safari macOS.
                      </li>
                    </ol>
                  </div>

                  <div className="rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2 font-semibold text-[#162A47]">
                      <Smartphone className="w-4 h-4 text-[#E87D1E]" />
                      <span>HP &amp; Tablet (Android &amp; iOS/iPadOS)</span>
                    </div>
                    <p className="text-[#475569]">
                      <strong className="text-[#162A47]">Android:</strong> Chrome → menu <strong>⋮</strong> → <strong>Install app</strong>.<br />
                      <strong className="text-[#162A47]">iPhone/iPad:</strong> Safari → tombol <strong>Share</strong> → <strong>Add to Home Screen</strong>.
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-4 w-full h-10 rounded-xl bg-[#162A47] hover:bg-[#1E385D] text-white text-xs font-semibold transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
