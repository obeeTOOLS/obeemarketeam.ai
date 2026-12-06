import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Link2,
  ListVideo,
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
import { useEffect, useMemo, useRef, useState } from 'react';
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

const SHOOTING_READY_STATUSES = new Set(['In Production', 'Approved', 'Scheduled']);

function triggerHaptic(ms = 14) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported vibration API
  }
}

function getStatusBadgeStyle(status: string): string {
  if (status === 'Approved') return 'bg-[#1A7A62]/25 text-[#5EEAD4] border-[#1A7A62]/50';
  if (status === 'In Production') return 'bg-[#E87D1E]/25 text-[#FBBF24] border-[#E87D1E]/50';
  if (status === 'Scheduled') return 'bg-[#2563EB]/25 text-[#93C5FD] border-[#2563EB]/50';
  if (status === 'Published') return 'bg-white/10 text-slate-300 border-white/15';
  return 'bg-white/5 text-slate-400 border-white/10';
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
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [playlistFilter, setPlaylistFilter] = useState<'ready' | 'all'>('all');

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

  const recordedSet = useMemo(
    () => new Set(session?.recordedIds ?? []),
    [session?.recordedIds]
  );

  const readyCount = useMemo(
    () =>
      (session?.playlistItems ?? []).filter((item) =>
        SHOOTING_READY_STATUSES.has(item.status)
      ).length,
    [session?.playlistItems]
  );

  const visiblePlaylistItems = useMemo(() => {
    const all = session?.playlistItems ?? [];
    if (playlistFilter === 'all' || readyCount === 0) return all;
    return all.filter(
      (item) => SHOOTING_READY_STATUSES.has(item.status) || item.id === session?.activeScriptId
    );
  }, [session?.playlistItems, session?.activeScriptId, playlistFilter, readyCount]);

  function flashFeedback(label: string) {
    setFeedbackLabel(label);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackLabel(null);
    }, 1300);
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
                  Scan QR baru dari tombol <strong>Remote HP</strong> di Teleprompter Tablet, atau pilih sesi aktif di bawah ini.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-xl bg-[#DF5B42]/15 border border-[#DF5B42]/45 text-xs text-[#FCA5A5] leading-relaxed">
              {errorMsg}
            </div>
          )}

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
                <strong className="text-white">Remote HP</strong>.
              </p>
            )}
          </section>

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

  // Screen 4: LIVE 1-THUMB ANTI-GLARE REMOTE CONTROLLER + BATCH FILMING PLAYLIST
  const isCountingDown = session.countdown >= 0;
  const currentSpeed = Number(session.speed.toFixed(1));
  const currentFont = Math.round(session.fontSize);

  const navList = visiblePlaylistItems.length > 0 ? visiblePlaylistItems : session.playlistItems;
  const hasPlaylist = session.playlistItems.length > 1;
  const currentIndex = navList.findIndex((item) => item.id === session.activeScriptId);
  const prevItem = currentIndex > 0 ? navList[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < navList.length - 1 ? navList[currentIndex + 1] : null;
  const isCurrentRecorded = Boolean(
    session.activeScriptId && recordedSet.has(session.activeScriptId)
  );
  const recordedCountInPlaylist = session.playlistItems.filter((it) =>
    recordedSet.has(it.id)
  ).length;

  return (
    <div className="min-h-dvh bg-[#070C15] text-white flex flex-col select-none">
      {/* Compact Live Status Header */}
      <header className="bg-[#0F1B2E] border-b border-white/10 px-4 py-3 shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] shrink-0 animate-pulse" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                <span className="truncate">{session.scriptTitle || 'Teleprompter Tablet'}</span>
                {isCurrentRecorded && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1A7A62]/30 text-[#5EEAD4] border border-[#1A7A62]/50 shrink-0">
                    ✓ Take
                  </span>
                )}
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
      <main className="flex-1 w-full max-w-md mx-auto px-4 py-3.5 flex flex-col justify-between gap-3.5">
        <div className="space-y-3.5">
          {/* Batch Filming Topic Switcher Bar (Instant Topic Switching Without Re-Scanning QR) */}
          {hasPlaylist && (
            <div className="bg-[#0F1B2E] border border-white/10 rounded-xl p-2 flex items-center gap-1.5">
              <button
                type="button"
                disabled={!prevItem}
                aria-label="Topik sebelumnya"
                onClick={() => {
                  if (!prevItem) return;
                  void dispatchCommand(
                    'switch_script',
                    `Pindah ke: ${prevItem.title}`,
                    prevItem.id
                  );
                }}
                className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-35 active:scale-95 flex items-center justify-center text-white shrink-0 transition-all"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setPlaylistOpen(true)}
                className="flex-1 min-w-0 h-10 px-2.5 rounded-lg bg-[#070C15] hover:bg-[#132238] border border-white/10 flex items-center justify-between gap-2 text-left transition-colors"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <ListVideo className="w-4 h-4 text-[#F59E3F] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-white truncate">
                      Topik {currentIndex >= 0 ? currentIndex + 1 : 1} / {navList.length}
                      {recordedCountInPlaylist > 0 && (
                        <span className="text-[#5EEAD4] font-mono font-normal ml-1.5">
                          ({recordedCountInPlaylist} ✓)
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Ketuk untuk pilih topik lain
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-[#F59E3F] shrink-0">
                  DAFTAR
                </span>
              </button>

              <button
                type="button"
                aria-label={isCurrentRecorded ? 'Batalkan tanda selesai rekam' : 'Tandai selesai rekam'}
                title={isCurrentRecorded ? 'Sudah direkam' : 'Tandai selesai take'}
                onClick={() => {
                  if (!session.activeScriptId) return;
                  void dispatchCommand(
                    'toggle_recorded',
                    isCurrentRecorded ? 'Tanda take dibatalkan' : 'Ditandai selesai take ✓',
                    session.activeScriptId
                  );
                }}
                className={`w-10 h-10 rounded-lg border active:scale-95 flex items-center justify-center shrink-0 transition-all ${
                  isCurrentRecorded
                    ? 'bg-[#1A7A62]/30 border-[#1A7A62] text-[#5EEAD4]'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={!nextItem}
                aria-label="Topik berikutnya"
                onClick={() => {
                  if (!nextItem) return;
                  void dispatchCommand(
                    'switch_script',
                    `Pindah ke: ${nextItem.title}`,
                    nextItem.id
                  );
                }}
                className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-35 active:scale-95 flex items-center justify-center text-white shrink-0 transition-all"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}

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
            <span className="text-xs font-mono font-semibold text-[#5EEAD4] truncate max-w-full">
              ✓ {feedbackLabel}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-slate-500">
              Kendali real-time aktif · Tetap di posisi duduk Anda
            </span>
          )}
        </footer>
      </main>

      {/* Batch Filming Playlist Drawer Modal */}
      {playlistOpen && hasPlaylist && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pilih Topik Syuting"
          onClick={() => setPlaylistOpen(false)}
          className="fixed inset-0 z-50 bg-[#04070D]/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[82dvh] bg-[#0F1B2E] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div>
                <h2 className="text-sm font-bold text-white">Daftar Topik Syuting</h2>
                <p className="text-[11px] font-mono text-slate-400">
                  {recordedCountInPlaylist} / {session.playlistItems.length} selesai take · Tanpa putus koneksi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlaylistOpen(false)}
                aria-label="Tutup daftar topik"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filter Toggle: Siap Syuting vs Semua */}
            {readyCount > 0 && readyCount < session.playlistItems.length && (
              <div className="px-4 py-2.5 border-b border-white/10 flex items-center gap-2 shrink-0 bg-[#0A1322]">
                <button
                  type="button"
                  onClick={() => setPlaylistFilter('all')}
                  className={`flex-1 h-8 rounded-lg text-xs font-bold transition-colors ${
                    playlistFilter === 'all'
                      ? 'bg-[#E87D1E] text-white'
                      : 'bg-white/5 text-slate-300 hover:text-white'
                  }`}
                >
                  Semua Antrean ({session.playlistItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPlaylistFilter('ready')}
                  className={`flex-1 h-8 rounded-lg text-xs font-bold transition-colors ${
                    playlistFilter === 'ready'
                      ? 'bg-[#1A7A62] text-white'
                      : 'bg-white/5 text-slate-300 hover:text-white'
                  }`}
                >
                  Siap Syuting ({readyCount})
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {navList.map((item, idx) => {
                const isActive = item.id === session.activeScriptId;
                const isDone = recordedSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border transition-colors flex items-center gap-2 p-2.5 ${
                      isActive
                        ? 'bg-[#E87D1E]/15 border-[#E87D1E]'
                        : isDone
                        ? 'bg-[#1A7A62]/10 border-[#1A7A62]/40'
                        : 'bg-[#070C15] border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setPlaylistOpen(false);
                        if (!isActive) {
                          void dispatchCommand(
                            'switch_script',
                            `Pindah ke: ${item.title}`,
                            item.id
                          );
                        }
                      }}
                      className="flex-1 min-w-0 text-left flex items-start gap-2.5"
                    >
                      <span
                        className={`w-6 h-6 rounded-md text-[11px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          isActive
                            ? 'bg-[#E87D1E] text-white'
                            : isDone
                            ? 'bg-[#1A7A62] text-white'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white leading-snug line-clamp-2">
                          {item.title}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {item.status && (
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${getStatusBadgeStyle(
                                item.status
                              )}`}
                            >
                              {item.status}
                            </span>
                          )}
                          {item.subtitle && (
                            <span className="text-[10px] text-slate-400 truncate max-w-[160px]">
                              {item.subtitle}
                            </span>
                          )}
                          {isActive && (
                            <span className="text-[10px] font-mono font-bold text-[#FBBF24]">
                              · Tampil di Tablet
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label={isDone ? 'Batalkan selesai take' : 'Tandai selesai take'}
                      onClick={() =>
                        void dispatchCommand(
                          'toggle_recorded',
                          isDone ? 'Tanda take dibatalkan' : `Selesai take: ${item.title}`,
                          item.id
                        )
                      }
                      className={`p-2 rounded-lg shrink-0 transition-colors ${
                        isDone
                          ? 'text-[#5EEAD4] bg-[#1A7A62]/25'
                          : 'text-slate-500 hover:text-slate-200 bg-white/5'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
