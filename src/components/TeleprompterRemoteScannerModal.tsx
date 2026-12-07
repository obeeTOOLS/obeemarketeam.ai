import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  KeyRound,
  Loader2,
  QrCode,
  Radio,
  RefreshCw,
  SwitchCamera,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  extractShortCode,
  listActiveRemoteSessions,
  parseRemoteManualInput,
  type ParsedRemoteTarget,
  type TeleprompterRemoteSession,
} from '../lib/teleprompterRemote';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

interface TeleprompterRemoteScannerModalProps {
  workspaceId: string | null;
  isSignedIn: boolean;
  isAuthBusy?: boolean;
  onSignIn?: () => void;
  onConnect: (target: ParsedRemoteTarget) => void;
  onClose: () => void;
}

function formatRelativeAge(updatedAtMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - updatedAtMs) / 1000));
  if (diffSec < 60) return 'Baru saja aktif';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Aktif ${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  return `Aktif ${diffHr} jam lalu`;
}

export const TeleprompterRemoteScannerModal: React.FC<TeleprompterRemoteScannerModalProps> = ({
  workspaceId,
  isSignedIn,
  isAuthBusy = false,
  onSignIn,
  onConnect,
  onClose,
}) => {
  // 1-Click Active Sessions state
  const [activeSessions, setActiveSessions] = useState<TeleprompterRemoteSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  // Camera QR Scanner state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanHint, setScanHint] = useState<string | null>(null);
  const [scanSuccessLabel, setScanSuccessLabel] = useState<string | null>(null);

  // Manual Code / Link state
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const connectedOnceRef = useRef(false);

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      } catch {
        // ignore
      }
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, []);

  const handleClose = useCallback(() => {
    stopCamera();
    onClose();
  }, [onClose, stopCamera]);

  const handleConnectTarget = useCallback(
    (target: ParsedRemoteTarget) => {
      if (connectedOnceRef.current) return;
      connectedOnceRef.current = true;
      stopCamera();
      onConnect(target);
    },
    [onConnect, stopCamera]
  );

  // Load active remote sessions for 1-click connect
  const loadSessions = useCallback(async () => {
    if (!workspaceId || !isSignedIn) {
      setActiveSessions([]);
      return;
    }
    setLoadingSessions(true);
    setSessionsError(null);
    try {
      const list = await listActiveRemoteSessions(workspaceId);
      setActiveSessions(list);
    } catch (err) {
      console.error('Failed to list active teleprompter sessions:', err);
      setSessionsError('Gagal memeriksa sesi aktif. Gunakan kamera scan QR atau kode manual.');
    } finally {
      setLoadingSessions(false);
    }
  }, [isSignedIn, workspaceId]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  // Escape key & unmount camera cleanup
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopCamera();
    };
  }, [handleClose, stopCamera]);

  const handleDecodedQr = useCallback(
    (rawValue: string) => {
      const trimmed = rawValue.trim();
      if (!trimmed || connectedOnceRef.current) return;
      const parsed = parseRemoteManualInput(trimmed, workspaceId || '');
      if (parsed) {
        setScanHint(null);
        setScanSuccessLabel('QR Remote terdeteksi! Menyambungkan...');
        handleConnectTarget(parsed);
      } else {
        setScanHint(
          'QR ini bukan kode Remote Teleprompter Marketeam AI. Arahkan ke QR di layar Teleprompter.'
        );
      }
    },
    [handleConnectTarget, workspaceId]
  );

  const startCamera = useCallback(
    async (preferredFacing: 'environment' | 'user' = facingMode) => {
      stopCamera();
      setCameraError(null);
      setScanHint(null);
      setScanSuccessLabel(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Browser ini belum mendukung akses kamera langsung. Gunakan 1-Klik Sesi Aktif atau masukkan Kode 6 Karakter di bawah.'
        );
        return;
      }

      setCameraStarting(true);

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: preferredFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          // Fallback to any available camera (e.g. desktop webcam)
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        setCameraActive(true);
        setCameraStarting(false);

        // Attach stream to video element on next frame once mounted
        requestAnimationFrame(async () => {
          const videoEl = videoRef.current;
          if (!videoEl || !streamRef.current) return;
          videoEl.srcObject = streamRef.current;
          videoEl.setAttribute('playsinline', 'true');
          try {
            await videoEl.play();
          } catch {
            // Autoplay fallback handled by muted + playsInline
          }

          // Initialize native BarcodeDetector if supported
          if (!detectorRef.current && typeof window !== 'undefined') {
            const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
              .BarcodeDetector;
            if (Ctor) {
              try {
                detectorRef.current = new Ctor({ formats: ['qr_code'] });
              } catch {
                detectorRef.current = null;
              }
            }
          }

          let busy = false;
          scanTimerRef.current = window.setInterval(async () => {
            if (busy || connectedOnceRef.current) return;
            const vid = videoRef.current;
            if (!vid || vid.readyState < 2 || vid.videoWidth === 0 || vid.videoHeight === 0) {
              return;
            }
            busy = true;
            try {
              // 1) Try native BarcodeDetector first
              if (detectorRef.current) {
                try {
                  const codes = await detectorRef.current.detect(vid);
                  if (codes && codes.length > 0 && codes[0].rawValue) {
                    handleDecodedQr(codes[0].rawValue);
                    return;
                  }
                } catch {
                  // Fall back to jsQR below
                  detectorRef.current = null;
                }
              }

              // 2) Universal canvas + jsQR fallback (works on iOS Safari, Firefox, Desktop)
              const canvas = canvasRef.current;
              if (!canvas) return;
              const maxDim = 640;
              const scale = Math.min(1, maxDim / Math.max(vid.videoWidth, vid.videoHeight));
              const w = Math.max(160, Math.round(vid.videoWidth * scale));
              const h = Math.max(160, Math.round(vid.videoHeight * scale));
              if (canvas.width !== w) canvas.width = w;
              if (canvas.height !== h) canvas.height = h;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (!ctx) return;
              ctx.drawImage(vid, 0, 0, w, h);
              const imageData = ctx.getImageData(0, 0, w, h);
              const result = jsQR(imageData.data, w, h, { inversionAttempts: 'dontInvert' });
              if (result && result.data) {
                handleDecodedQr(result.data);
              }
            } finally {
              busy = false;
            }
          }, 200);
        });
      } catch (err) {
        stopCamera();
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Izin kamera ditolak oleh browser. Izinkan akses kamera di pengaturan browser, atau gunakan 1-Klik Sesi Aktif / Kode Manual di bawah.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError(
            'Kamera tidak ditemukan di perangkat ini. Gunakan 1-Klik Sesi Aktif atau masukkan Kode 6 Karakter.'
          );
        } else {
          setCameraError(
            'Kamera tidak dapat dibuka saat ini (pastikan tidak sedang dipakai aplikasi lain). Anda tetap bisa pakai 1-Klik Sesi Aktif atau Kode Manual.'
          );
        }
      }
    },
    [facingMode, handleDecodedQr, stopCamera]
  );

  const handleToggleFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraActive) {
      void startCamera(next);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    const parsed = parseRemoteManualInput(manualInput, workspaceId || '');
    if (!parsed) {
      if (!workspaceId && manualInput.trim().length <= 10) {
        setManualError(
          'Untuk kode 6 karakter singkat, login Google dulu di perangkat ini atau tempel link QR lengkap.'
        );
      } else {
        setManualError(
          'Format tidak dikenali. Masukkan kode 6 karakter dari Teleprompter atau tempel link QR lengkap.'
        );
      }
      return;
    }
    handleConnectTarget(parsed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B172A]/75 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="remote-scanner-modal-title"
    >
      <div
        className="fixed inset-0"
        onClick={handleClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg max-h-[92dvh] bg-[#FAF6F0] border border-[#E6DFD5] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-[#162A47] text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E87D1E]/20 border border-[#E87D1E]/40 text-[#F59E3F] flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="remote-scanner-modal-title"
                className="font-display text-sm sm:text-base font-bold tracking-tight truncate"
              >
                Remote Teleprompter
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                Sambungkan langsung dari dalam aplikasi — tanpa Google Lens
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup modal Remote Teleprompter"
            className="p-2 -mr-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Section 1: 1-Click Active Sessions (Same Account / Workspace) */}
          <section className="bg-white border border-[#E6DFD5] rounded-xl p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Radio className="w-4 h-4 text-[#1A7A62] shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold text-[#162A47] truncate">
                  1-Klik Sesi Aktif (Tanpa Scan QR)
                </h3>
              </div>
              {isSignedIn && workspaceId && (
                <button
                  type="button"
                  onClick={() => void loadSessions()}
                  disabled={loadingSessions}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#162A47] hover:text-[#E87D1E] px-2 py-1 rounded-md hover:bg-[#FAF6F0] transition-colors shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingSessions ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              )}
            </div>

            {!isSignedIn ? (
              <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <p className="text-[11px] text-[#9A3412] leading-relaxed">
                  Masuk dengan akun Google yang sama seperti di Tablet agar sesi Teleprompter aktif langsung muncul otomatis untuk koneksi 1-klik.
                </p>
                {onSignIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={isAuthBusy}
                    className="h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    {isAuthBusy ? 'Memproses...' : 'Login Google'}
                  </button>
                )}
              </div>
            ) : loadingSessions && activeSessions.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-[#64748B] py-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#1A7A62]" />
                <span>Mencari Teleprompter yang sedang aktif di perangkat lain...</span>
              </div>
            ) : sessionsError ? (
              <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                {sessionsError}
              </p>
            ) : activeSessions.length > 0 ? (
              <div className="space-y-2">
                {activeSessions.slice(0, 3).map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between gap-3 bg-[#EEF7F4] border border-[#B6DDD2] rounded-xl px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#1A7A62] animate-pulse shrink-0" />
                        <p className="text-xs font-bold text-[#162A47] truncate">
                          {session.scriptTitle || 'Sesi Teleprompter Aktif'}
                        </p>
                      </div>
                      <p className="text-[11px] text-[#475569] mt-0.5 font-mono">
                        Kode {extractShortCode(session.id)} · {formatRelativeAge(session.updatedAtMs)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleConnectTarget({
                          workspaceId: session.ownerId,
                          sessionId: session.id,
                        })
                      }
                      className="h-8 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
                    >
                      Sambungkan
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                Belum ada sesi Teleprompter aktif di akun ini. Buka <strong>Remote HP</strong> di layar Teleprompter Tablet lalu klik <strong>Refresh</strong>, atau langsung scan QR menggunakan kamera di bawah.
              </p>
            )}
          </section>

          {/* Section 2: In-App Camera QR Scanner */}
          <section className="bg-white border border-[#E6DFD5] rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Camera className="w-4 h-4 text-[#E87D1E] shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold text-[#162A47] truncate">
                  Scan QR dengan Kamera Aplikasi
                </h3>
              </div>
              {cameraActive && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleFacing}
                    title="Ganti kamera depan / belakang"
                    className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md transition-colors"
                  >
                    <SwitchCamera className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Ganti</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-md transition-colors"
                  >
                    <CameraOff className="w-3.5 h-3.5" />
                    <span>Matikan</span>
                  </button>
                </div>
              )}
            </div>

            {/* Camera Viewfinder */}
            <div className="relative w-full aspect-[4/3] max-h-72 bg-[#0F1E33] rounded-xl overflow-hidden flex items-center justify-center border border-[#243E63]">
              <video
                ref={videoRef}
                muted
                playsInline
                autoPlay
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

              {cameraActive ? (
                <>
                  {/* Viewfinder Reticle Overlay */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="relative w-44 h-44 sm:w-48 sm:h-48">
                      <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#F59E3F] rounded-tl-lg" />
                      <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#F59E3F] rounded-tr-lg" />
                      <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#F59E3F] rounded-bl-lg" />
                      <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#F59E3F] rounded-br-lg" />
                    </div>
                  </div>
                  <div className="pointer-events-none absolute bottom-2.5 inset-x-3 flex justify-center">
                    <div className="bg-[#0B172A]/85 text-white text-[11px] font-medium px-3 py-1.5 rounded-lg text-center max-w-full">
                      {scanSuccessLabel ? (
                        <span className="inline-flex items-center gap-1.5 text-[#5EEAD4]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          {scanSuccessLabel}
                        </span>
                      ) : scanHint ? (
                        <span className="text-[#FDE68A]">{scanHint}</span>
                      ) : (
                        'Arahkan kamera ke QR Code di layar Teleprompter Tablet'
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-5 text-center space-y-3 max-w-xs">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-white/10 border border-white/15 text-[#F59E3F] flex items-center justify-center">
                    {cameraStarting ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <QrCode className="w-6 h-6" />
                    )}
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Arahkan kamera HP ke QR Code Teleprompter — otomatis tersambung langsung di dalam aplikasi ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => void startCamera(facingMode)}
                    disabled={cameraStarting}
                    className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-bold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-xl transition-colors shadow-md disabled:opacity-60"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{cameraStarting ? 'Membuka Kamera...' : 'Buka Kamera Scan QR'}</span>
                  </button>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="flex items-start gap-2 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2.5 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{cameraError}</span>
              </div>
            )}
          </section>

          {/* Section 3: Manual 6-Char Code / Link Fallback */}
          <section className="bg-white border border-[#E6DFD5] rounded-xl p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#162A47] shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold text-[#162A47]">
                Atau Masukkan Kode 6 Karakter / Link
              </h3>
            </div>
            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => {
                  setManualInput(e.target.value);
                  if (manualError) setManualError(null);
                }}
                placeholder="Contoh: A7K9M2 atau tempel link QR"
                className="flex-1 min-w-0 h-9 px-3 text-xs font-mono text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!manualInput.trim()}
                className="h-9 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                Sambungkan
              </button>
            </form>
            {manualError && (
              <p className="text-[11px] text-[#B91C1C] leading-relaxed">{manualError}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
