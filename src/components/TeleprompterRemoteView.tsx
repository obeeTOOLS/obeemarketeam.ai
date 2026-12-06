import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Link2,
  Loader2,
  LogIn,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Timer,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  connectRemoteController,
  extractShortCode,
  listActiveRemoteSessions,
  parseRemoteManualInput,
  sendRemoteCommand,
  subscribeRemoteSession,
  type ParsedRemoteTarget,
  type TeleprompterRemoteCommandType,
  type TeleprompterRemoteSession,
  type TeleprompterScriptAlign,
} from '../lib/teleprompterRemote';

interface TeleprompterRemoteViewProps {
  initialTarget: ParsedRemoteTarget | null;
  isSignedIn: boolean;
  isVerified: boolean;
  userEmail: string | null;
  defaultWorkspaceId: string | null;
  isAuthBusy: boolean;
  onSignIn: () => void;
  onSignInRedirect: () => void;
  onExitRemote: () => void;
}

const MIN_SPEED = 0.4;
const MAX_SPEED = 10.0;
const SPEED_STEP = 0.2;
const MIN_FONT = 26;
const MAX_FONT = 68;
const FONT_STEP = 4;

function triggerHaptic(ms = 14) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported vibration API
  }
}

export function TeleprompterRemoteView({
  initialTarget,
  isSignedIn,
  isVerified,
  userEmail,
  defaultWorkspaceId,
  isAuthBusy,
  onSignIn,
  onSignInRedirect,
  onExitRemote,
}: TeleprompterRemoteViewProps) {
  const [target, setTarget] = useState<ParsedRemoteTarget | null>(initialTarget);
  const [session, setSession] = useState<TeleprompterRemoteSession | null>(null);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'closed' | 'error'>(
    initialTarget ? 'connecting' : 'idle'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackLabel, setFeedbackLabel] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [discoveredSessions, setDiscoveredSessions] = useState<TeleprompterRemoteSession[]>([]);
  const [loadingDiscovery, setLoadingDiscovery] = useState(false);

  const handshakeDoneRef = useRef<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialTarget) {
      setTarget(initialTarget);
    }
  }, [initialTarget]);

  // Discover active sessions when user opens Remote without an active target
  useEffect(() => {
    if (!isSignedIn || !isVerified || !defaultWorkspaceId || target) return;
    let cancelled = false;
    setLoadingDiscovery(true);
    void listActiveRemoteSessions(defaultWorkspaceId)
      .then((list) => {
        if (!cancelled) {
          setDiscoveredSessions(list);
        }
      })
      .catch(() => {
        if (!cancelled) setDiscoveredSessions([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDiscovery(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, isVerified, defaultWorkspaceId, target]);

  // Real-time Firestore subscription to the paired tablet Teleprompter session
  useEffect(() => {
    if (!isSignedIn || !isVerified || !target) return;

    setStatus('connecting');
    setErrorMsg(null);
    handshakeDoneRef.current = null;

    const unsubscribe = subscribeRemoteSession(
      target.workspaceId,
      target.sessionId,
      (incoming) => {
        if (!incoming || !incoming.active) {
          setSession(incoming);
          setStatus('closed');
          return;
        }
        setSession(incoming);
        setStatus('connected');

        const sessionKey = `${target.workspaceId}/${target.sessionId}`;
        if (handshakeDoneRef.current !== sessionKey) {
          handshakeDoneRef.current = sessionKey;
          void connectRemoteController(target.workspaceId, target.sessionId).catch(() => {
            // Non-blocking handshake retry happens on first command
          });
        }
      },
      (err) => {
        const raw = err instanceof Error ? err.message : String(err ?? '');
        if (raw.includes('permission-denied') || raw.includes('Missing or insufficient')) {
          setErrorMsg(
            'Akses ditolak. Pastikan HP ini login dengan akun Google yang sama dengan Tablet (atau anggota Editor workspace).'
          );
        } else {
          setErrorMsg('Koneksi ke sesi teleprompter terputus. Periksa jaringan lalu coba lagi.');
        }
        setStatus('error');
      }
    );

    return () => unsubscribe();
  }, [isSignedIn, isVerified, target]);

  function flashFeedback(label: string) {
    setFeedbackLabel(label);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackLabel(null);
    }, 1100);
  }

  async function dispatchCommand(
    commandType: TeleprompterRemoteCommandType,
    label: string,
    commandValue = ''
  ) {
    if (!target || status !== 'connected') return;
    triggerHaptic(16);
    flashFeedback(label);
    try {
      await sendRemoteCommand(target.workspaceId, target.sessionId, commandType, commandValue);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err ?? '');
      if (raw.includes('permission-denied')) {
        setErrorMsg('Sesi mungkin sudah ditutup dari Tablet atau akun berbeda.');
      } else {
        setErrorMsg('Perintah gagal terkirim. Coba tap sekali lagi.');
      }
    }
  }

  function handleManualConnect(e: React.FormEvent) {
    e.preventDefault();
    if (!defaultWorkspaceId) return;
    const parsed = parseRemoteManualInput(manualInput, defaultWorkspaceId);
    if (!parsed) {
      setErrorMsg('Kode atau link remote tidak valid. Masukkan 6 karakter kode dari layar Tablet.');
      return;
    }
    setErrorMsg(null);
    setTarget(parsed);
  }

  async function handleRefreshDiscovery() {
    if (!defaultWorkspaceId) return;
    setLoadingDiscovery(true);
    try {
      const list = await listActiveRemoteSessions(defaultWorkspaceId);
      setDiscoveredSessions(list);
    } catch {
      setDiscoveredSessions([]);
    } finally {
      setLoadingDiscovery(false);
    }
  }

  // Screen 1: Sign-in gate for unauthenticated phone browser
  if (!isSignedIn || !isVerified) {
    return (
      <div className="min-h-dvh bg-[#070C15] text-white flex flex-col justify-between p-5 select-none">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#E87D1E]/20 border border-[#E87D1E]/50 flex items-center justify-center text-[#F59E3F]">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">Remote Teleprompter</div>
              <div className="text-[11px] font-mono text-slate-400">
                {target ? `Kode Sesi: ${extractShortCode(target.sessionId)}` : 'Marketeam AI'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onExitRemote}
            className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            <span>Tutup</span>
          </button>
        </header>

        <main className="max-w-sm w-full mx-auto bg-[#0F1B2E] border border-white/10 rounded-2xl p-6 space-y-5 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1A7A62]/20 border border-[#1A7A62]/50 flex items-center justify-center text-[#5EEAD4]">
            <Radio className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-white">Hubungkan HP sebagai Remote</h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Masuk sekali dengan akun Google yang sama dengan Tablet teleprompter Anda agar kendali jarak jauh berjalan aman dan real-time.
            </p>
          </div>
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={isAuthBusy}
              onClick={onSignIn}
              className="w-full h-12 rounded-xl bg-[#1A7A62] hover:bg-[#14634F] disabled:opacity-60 text-sm font-bold text-white inline-flex items-center justify-center gap-2 transition-colors"
            >
              {isAuthBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>Masuk Google &amp; Hubungkan</span>
            </button>
            <button
              type="button"
              disabled={isAuthBusy}
              onClick={onSignInRedirect}
              className="w-full h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 transition-colors"
            >
              Popup terblokir? Gunakan Login Redirect
            </button>
          </div>
        </main>

        <footer className="text-center text-[11px] text-slate-500 font-mono">
          Mode layar gelap anti-silau untuk syuting solo
        </footer>
      </div>
    );
  }

  // Screen 2: No target selected yet or session closed -> quick connect / active session picker
  if (!target || status === 'closed' || status === 'error') {
    return (
      <div className="min-h-dvh bg-[#070C15] text-white flex flex-col p-5 select-none">
        <header className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#E87D1E]/20 border border-[#E87D1E]/50 flex items-center justify-center text-[#F59E3F]">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold">Remote Teleprompter</div>
              <div className="text-[11px] font-mono text-slate-400 truncate max-w-[200px]">
                {userEmail || 'Terverifikasi'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onExitRemote}
            className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            <span>Buka Aplikasi</span>
          </button>
        </header>

        <main className="flex-1 max-w-md w-full mx-auto py-6 space-y-5">
          {status === 'closed' && (
            <div className="p-4 rounded-xl bg-[#E87D1E]/15 border border-[#E87D1E]/40 text-xs text-[#FBD38D] flex items-start gap-3">
              <WifiOff className="w-4 h-4 shrink-0 mt-0.5 text-[#F59E3F]" />
              <div className="space-y-1">
                <div className="font-bold text-white">Sesi Remote di Tablet Telah Ditutup</div>
                <p className="text-slate-300 leading-relaxed">
                  Scan QR baru dari tombol <strong>Remote</strong> di Teleprompter Tablet, atau pilih sesi aktif di bawah ini.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-xl bg-[#DF5B42]/15 border border-[#DF5B42]/45 text-xs text-[#FCA5A5] leading-relaxed">
              {errorMsg}
            </div>
          )}

          {/* Active sessions auto-discovered in same account */}
          <section className="bg-[#0F1B2E] border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Teleprompter Aktif di Akun Anda
              </h2>
              <button
                type="button"
                onClick={() => void handleRefreshDiscovery()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5EEAD4] hover:text-white"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingDiscovery ? 'animate-spin' : ''}`} />
                <span>Segarkan</span>
              </button>
            </div>

            {loadingDiscovery ? (
              <div className="py-5 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mencari layar Teleprompter aktif...</span>
              </div>
            ) : discoveredSessions.length > 0 ? (
              <div className="space-y-2">
                {discoveredSessions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setTarget({ workspaceId: item.ownerId, sessionId: item.id });
                    }}
                    className="w-full text-left p-3.5 rounded-xl bg-[#070C15] hover:bg-[#132238] border border-[#1A7A62]/45 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {item.scriptTitle || 'Naskah Teleprompter'}
                      </div>
                      <div className="text-[11px] font-mono text-[#5EEAD4] mt-0.5">
                        Kode {extractShortCode(item.id)} · Progres {item.progressPct}%
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-[#1A7A62] text-xs font-bold text-white shrink-0">
                      Hubungkan
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed py-2">
                Belum ada sesi Remote aktif. Di Tablet, buka Teleprompter lalu klik tombol{' '}
                <strong className="text-white">Remote</strong>.
              </p>
            )}
          </section>

          {/* Manual code / link connect */}
          <form
            onSubmit={handleManualConnect}
            className="bg-[#0F1B2E] border border-white/10 rounded-2xl p-4 space-y-3"
          >
            <label
              htmlFor="manual-remote-code"
              className="block text-xs font-bold uppercase tracking-wider text-slate-300"
            >
              Atau Masukkan Kode 6 Karakter / Link Remote
            </label>
            <div className="flex gap-2">
              <input
                id="manual-remote-code"
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Contoh: 4K9P2M"
                className="flex-1 h-11 px-3.5 rounded-xl bg-[#070C15] border border-white/15 focus:border-[#E87D1E] focus:outline-none text-sm font-mono uppercase tracking-wider text-white placeholder:text-slate-500 placeholder:normal-case placeholder:tracking-normal"
              />
              <button
                type="submit"
                className="h-11 px-4 rounded-xl bg-[#E87D1E] hover:bg-[#D26D14] text-xs font-bold text-white inline-flex items-center gap-1.5 shrink-0"
              >
                <Link2 className="w-4 h-4" />
                <span>Sambung</span>
              </button>
            </div>
          </form>
        </main>
      </div>
    );
  }

  // Screen 3: Connecting loader
  if (status === 'connecting' || !session) {
    return (
      <div className="min-h-dvh bg-[#070C15] text-white flex flex-col items-center justify-center p-6 gap-3 select-none">
        <Loader2 className="w-8 h-8 text-[#E87D1E] animate-spin" />
        <div className="text-sm font-bold">Menghubungkan ke Tablet...</div>
        <div className="text-xs font-mono text-slate-400">
          Sesi {extractShortCode(target.sessionId)}
        </div>
      </div>
    );
  }

  // Screen 4: LIVE 1-THUMB ANTI-GLARE REMOTE CONTROLLER
  const isCountingDown = session.countdown >= 0;
  const currentSpeed = Number(session.speed.toFixed(1));
  const currentFont = Math.round(session.fontSize);

  return (
    <div className="min-h-dvh bg-[#070C15] text-white flex flex-col select-none">
      {/* Compact Live Status Header */}
      <header className="bg-[#0F1B2E] border-b border-white/10 px-4 py-3 shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] shrink-0 animate-pulse" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {session.scriptTitle || 'Teleprompter Tablet'}
              </div>
              <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
                <span className="text-[#5EEAD4]">Terhubung · {extractShortCode(session.id)}</span>
                <span>·</span>
                <span className="tabular-nums">{session.progressPct}%</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitRemote}
            aria-label="Keluar dari Remote"
            className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Tutup</span>
          </button>
        </div>

        {/* Live Progress Strip */}
        <div className="max-w-md mx-auto mt-2.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-[#E87D1E] transition-all duration-300"
            style={{ width: `${session.progressPct}%` }}
          />
        </div>
      </header>

      {/* Main 1-Thumb Studio Controller Surface */}
      <main className="flex-1 w-full max-w-md mx-auto px-4 py-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          {/* Primary Huge Play / Pause / Countdown Cancel Button */}
          <button
            type="button"
            onClick={() =>
              void dispatchCommand(
                'toggle_play',
                session.isPlaying
                  ? 'Dijeda'
                  : isCountingDown
                  ? 'Hitung mundur dibatalkan'
                  : 'Teleprompter mulai'
              )
            }
            className={`w-full h-24 rounded-2xl flex flex-col items-center justify-center gap-1 border-2 active:scale-[0.98] transition-all shadow-lg ${
              session.isPlaying
                ? 'bg-[#DF5B42] hover:bg-[#C94B33] border-[#F87171]/60 text-white'
                : isCountingDown
                ? 'bg-[#E87D1E] hover:bg-[#D26D14] border-[#FBBF24]/60 text-white'
                : 'bg-[#1A7A62] hover:bg-[#14634F] border-[#34D399]/50 text-white'
            }`}
          >
            <div className="flex items-center gap-2.5 text-2xl font-black tracking-tight">
              {session.isPlaying ? (
                <>
                  <Pause className="w-7 h-7 fill-current" />
                  <span>JEDA</span>
                </>
              ) : isCountingDown ? (
                <>
                  <Timer className="w-7 h-7" />
                  <span>BATAL ({session.countdown})</span>
                </>
              ) : (
                <>
                  <Play className="w-7 h-7 fill-current" />
                  <span>MULAI</span>
                </>
              )}
            </div>
            <span className="text-[11px] font-mono opacity-85">
              {session.isPlaying
                ? `Sedang berjalan · Speed ${currentSpeed.toFixed(1)}`
                : isCountingDown
                ? 'Menghitung mundur di layar Tablet...'
                : session.useCountdown
                ? 'Mulai dengan hitung mundur 3 detik'
                : 'Langsung jalan tanpa hitung mundur'}
            </span>
          </button>

          {/* Retake & Position Row: Mundur / Awal / Maju */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => void dispatchCommand('nudge_up', 'Mundur 2 baris')}
              className="h-16 rounded-xl bg-[#0F1B2E] hover:bg-[#162742] active:scale-[0.97] border border-white/10 flex flex-col items-center justify-center gap-1 transition-all"
            >
              <ArrowUp className="w-5 h-5 text-[#5EEAD4]" />
              <span className="text-xs font-bold text-white">Mundur</span>
            </button>
            <button
              type="button"
              onClick={() => void dispatchCommand('reset_top', 'Kembali ke awal')}
              className="h-16 rounded-xl bg-[#0F1B2E] hover:bg-[#162742] active:scale-[0.97] border border-white/10 flex flex-col items-center justify-center gap-1 transition-all"
            >
              <RotateCcw className="w-5 h-5 text-[#F59E3F]" />
              <span className="text-xs font-bold text-white">Awal 0%</span>
            </button>
            <button
              type="button"
              onClick={() => void dispatchCommand('nudge_down', 'Maju 2 baris')}
              className="h-16 rounded-xl bg-[#0F1B2E] hover:bg-[#162742] active:scale-[0.97] border border-white/10 flex flex-col items-center justify-center gap-1 transition-all"
            >
              <ArrowDown className="w-5 h-5 text-[#5EEAD4]" />
              <span className="text-xs font-bold text-white">Maju</span>
            </button>
          </div>

          {/* Speed & Font Size Tactile Steppers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Speed */}
            <div className="bg-[#0F1B2E] border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Kurangi kecepatan"
                onClick={() => {
                  const next = Math.max(MIN_SPEED, Number((currentSpeed - SPEED_STEP).toFixed(1)));
                  void dispatchCommand('set_speed', `Speed ${next.toFixed(1)}`, next.toFixed(1));
                }}
                className="w-12 h-12 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 flex items-center justify-center text-white"
              >
                <Minus className="w-5 h-5" />
              </button>
              <div className="text-center">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Kecepatan
                </div>
                <div className="text-xl font-black font-mono text-[#5EEAD4] tabular-nums">
                  {currentSpeed.toFixed(1)}
                </div>
              </div>
              <button
                type="button"
                aria-label="Tambah kecepatan"
                onClick={() => {
                  const next = Math.min(MAX_SPEED, Number((currentSpeed + SPEED_STEP).toFixed(1)));
                  void dispatchCommand('set_speed', `Speed ${next.toFixed(1)}`, next.toFixed(1));
                }}
                className="w-12 h-12 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 flex items-center justify-center text-white"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* Font Size */}
            <div className="bg-[#0F1B2E] border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Kecilkan font"
                onClick={() => {
                  const next = Math.max(MIN_FONT, currentFont - FONT_STEP);
                  void dispatchCommand('set_font', `Font ${next}px`, String(next));
                }}
                className="w-12 h-12 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 flex items-center justify-center text-white"
              >
                <Minus className="w-5 h-5" />
              </button>
              <div className="text-center">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Ukuran Font
                </div>
                <div className="text-xl font-black font-mono text-white tabular-nums">
                  {currentFont}
                </div>
              </div>
              <button
                type="button"
                aria-label="Besarkan font"
                onClick={() => {
                  const next = Math.min(MAX_FONT, currentFont + FONT_STEP);
                  void dispatchCommand('set_font', `Font ${next}px`, String(next));
                }}
                className="w-12 h-12 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 flex items-center justify-center text-white"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Rig & Display Toggles (2x2 Grid) */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                void dispatchCommand(
                  'toggle_focus',
                  session.focusMode ? 'Mode Fokus dimatikan' : 'Mode Fokus aktif di Tablet'
                )
              }
              className={`h-13 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all ${
                session.focusMode
                  ? 'bg-[#E87D1E]/25 border-[#E87D1E] text-[#FBBF24]'
                  : 'bg-[#0F1B2E] border-white/10 text-slate-200'
              }`}
            >
              {session.focusMode ? (
                <Minimize2 className="w-4 h-4 shrink-0" />
              ) : (
                <Maximize2 className="w-4 h-4 shrink-0" />
              )}
              <span>{session.focusMode ? 'Mode Fokus: ON' : 'Mode Fokus'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void dispatchCommand(
                  'toggle_mirror',
                  session.isMirrored ? 'Mirror dimatikan' : 'Mirror diaktifkan'
                )
              }
              className={`h-13 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all ${
                session.isMirrored
                  ? 'bg-[#E87D1E]/25 border-[#E87D1E] text-[#FBBF24]'
                  : 'bg-[#0F1B2E] border-white/10 text-slate-200'
              }`}
            >
              <FlipHorizontal2 className="w-4 h-4 shrink-0" />
              <span>{session.isMirrored ? 'Mirror: ON' : 'Mirror'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void dispatchCommand(
                  'toggle_cues',
                  session.hideCues ? 'Arahan Cue ditampilkan' : 'Hanya teks bicara'
                )
              }
              className={`h-13 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all ${
                session.hideCues
                  ? 'bg-[#1A7A62]/30 border-[#1A7A62] text-[#5EEAD4]'
                  : 'bg-[#0F1B2E] border-white/10 text-slate-200'
              }`}
            >
              {session.hideCues ? (
                <EyeOff className="w-4 h-4 shrink-0" />
              ) : (
                <Eye className="w-4 h-4 shrink-0" />
              )}
              <span>{session.hideCues ? 'Teks Saja' : 'Tampil Cue'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void dispatchCommand(
                  'toggle_countdown',
                  session.useCountdown ? 'Hitung mundur 3s mati' : 'Hitung mundur 3s aktif'
                )
              }
              className={`h-13 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all ${
                session.useCountdown
                  ? 'bg-white/15 border-white/30 text-white'
                  : 'bg-[#0F1B2E] border-white/10 text-slate-400'
              }`}
            >
              <Timer className="w-4 h-4 shrink-0" />
              <span>{session.useCountdown ? 'Countdown 3s: ON' : 'Countdown 3s: OFF'}</span>
            </button>
          </div>

          {/* Text Alignment Row */}
          <div className="bg-[#0F1B2E] border border-white/10 rounded-xl p-2 flex items-center justify-between gap-1.5">
            {(
              [
                { id: 'left', label: 'Kiri', Icon: AlignLeft },
                { id: 'center', label: 'Tengah', Icon: AlignCenter },
                { id: 'right', label: 'Kanan', Icon: AlignRight },
                { id: 'justify', label: 'Rata', Icon: AlignJustify },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() =>
                  void dispatchCommand('set_align', `Rata ${label}`, id as TeleprompterScriptAlign)
                }
                className={`flex-1 h-10 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  session.textAlign === id
                    ? 'bg-white/20 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Command Feedback / Error Strip */}
        <footer className="min-h-[28px] flex items-center justify-center text-center">
          {errorMsg ? (
            <span className="text-xs text-[#FCA5A5]">{errorMsg}</span>
          ) : feedbackLabel ? (
            <span className="text-xs font-mono font-semibold text-[#5EEAD4]">
              ✓ {feedbackLabel}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-slate-500">
              Kendali real-time aktif · Tetap di posisi duduk Anda
            </span>
          )}
        </footer>
      </main>
    </div>
  );
}
