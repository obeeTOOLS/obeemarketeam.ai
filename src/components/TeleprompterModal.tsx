import {
  Check,
  CheckSquare,
  ClipboardList,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  ListVideo,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Square,
  Timer,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface TeleprompterModalProps {
  title: string;
  subtitle?: string;
  scriptText: string;
  onSaveScript?: (updatedScript: string) => void;
  onClose: () => void;
}

interface ParsedBlock {
  id: string;
  kind: 'heading' | 'cue' | 'spoken';
  text: string;
  tag?: string;
}

interface ShotListItem {
  id: string;
  section: string;
  tag: string;
  description: string;
}

const CUE_LINE_REGEX =
  /^\s*(?:\[(B-?ROLL|VISUAL|TEKS\s*LAYAR|ON-?SCREEN(?:\s*TEXT)?|AUDIO|SFX|MUSIC|KAMERA|CAMERA|SHOT|CUT(?:\s*TO)?|TRANSISI|TRANSITION|HOOK|CTA)\s*:?\s*([^\]]*)\]|(?:B-?ROLL|Visual|Teks\s*Layar|On-?Screen\s*Text|Arahan\s*Visual|Kamera|Shot|Audio|SFX)\s*:\s*(.+))$/i;

const INLINE_CUE_REGEX =
  /(\[(?:B-?ROLL|VISUAL|TEKS\s*LAYAR|ON-?SCREEN(?:\s*TEXT)?|AUDIO|SFX|KAMERA|CAMERA|SHOT|CUT(?:\s*TO)?|TRANSISI|PAUSE|JEDA|EKSPRESI)[^\]]*\])/gi;

function cleanSpokenMarkdown(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*•]\s+/, '')
    .replace(/^\s*>\s+/, '')
    .trim();
}

function parseScript(scriptText: string): {
  blocks: ParsedBlock[];
  shotList: ShotListItem[];
  spokenWordCount: number;
} {
  const lines = scriptText.replace(/\r\n/g, '\n').split('\n');
  const blocks: ParsedBlock[] = [];
  const shotList: ShotListItem[] = [];
  let currentSection = 'Pembuka';
  let spokenWordCount = 0;

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed || /^---+$/.test(trimmed)) return;

    // Heading / Chapter / Timestamp header
    if (
      /^#{1,4}\s+/.test(trimmed) ||
      /^\*\*(?:Chapter|Bagian|Segmen|Scene|Beat|Hook|Intro|Outro|\d{1,2}:\d{2})/i.test(trimmed)
    ) {
      const cleanHeading = trimmed.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '').trim();
      currentSection = cleanHeading;
      blocks.push({
        id: `b_${idx}`,
        kind: 'heading',
        text: cleanHeading,
      });
      return;
    }

    // Pure stage / B-Roll / Visual cue line
    const cueMatch = trimmed.match(CUE_LINE_REGEX);
    if (cueMatch) {
      const tag = (cueMatch[1] || trimmed.split(':')[0] || 'VISUAL')
        .replace(/^\[|\]$/g, '')
        .trim()
        .toUpperCase();
      const desc = (cueMatch[2] || cueMatch[3] || trimmed).trim();
      blocks.push({
        id: `b_${idx}`,
        kind: 'cue',
        tag,
        text: desc,
      });
      shotList.push({
        id: `shot_${idx}`,
        section: currentSection,
        tag,
        description: desc,
      });
      return;
    }

    // Spoken line (may still contain inline [B-ROLL: ...] cues)
    const cleaned = cleanSpokenMarkdown(trimmed);
    if (!cleaned) return;

    // Collect any inline bracketed cues into the shot list as well
    const inlineMatches = cleaned.match(INLINE_CUE_REGEX);
    if (inlineMatches) {
      inlineMatches.forEach((m, mIdx) => {
        const inner = m.slice(1, -1).trim();
        const colonPos = inner.indexOf(':');
        const tag = colonPos > 0 ? inner.slice(0, colonPos).trim().toUpperCase() : 'CUE';
        const description = colonPos > 0 ? inner.slice(colonPos + 1).trim() : inner;
        shotList.push({
          id: `shot_${idx}_${mIdx}`,
          section: currentSection,
          tag,
          description,
        });
      });
    }

    const spokenOnlyText = cleaned.replace(INLINE_CUE_REGEX, ' ').replace(/\s+/g, ' ').trim();
    if (spokenOnlyText) {
      spokenWordCount += spokenOnlyText.split(/\s+/).filter(Boolean).length;
    }

    blocks.push({
      id: `b_${idx}`,
      kind: 'spoken',
      text: cleaned,
    });
  });

  return { blocks, shotList, spokenWordCount };
}

function renderSpokenWithInlineCues(text: string, hideCues: boolean) {
  if (hideCues) {
    return text.replace(INLINE_CUE_REGEX, ' ').replace(/\s+/g, ' ').trim();
  }
  const parts = text.split(INLINE_CUE_REGEX);
  return parts.map((part, i) => {
    if (INLINE_CUE_REGEX.test(part)) {
      INLINE_CUE_REGEX.lastIndex = 0;
      return (
        <span
          key={i}
          className="inline-block mx-1 px-2 py-0.5 text-[0.52em] align-middle font-mono font-semibold text-[#F59E3F] bg-[#F59E3F]/15 border border-[#F59E3F]/40 rounded-md"
        >
          {part}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function TeleprompterModal({
  title,
  subtitle,
  scriptText,
  onSaveScript,
  onClose,
}: TeleprompterModalProps) {
  const [activeMode, setActiveMode] = useState<'prompter' | 'edit' | 'shotlist'>('prompter');
  const [liveScript, setLiveScript] = useState(scriptText);
  const [draftScript, setDraftScript] = useState(scriptText);
  const [savedNotice, setSavedNotice] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [useCountdown, setUseCountdown] = useState(true);
  const [speed, setSpeed] = useState(3.2); // 1.0 - 10.0
  const [fontSize, setFontSize] = useState(44); // 26 - 68 px
  const [widthMode, setWidthMode] = useState<'narrow' | 'medium' | 'wide'>('medium');
  const [isMirrored, setIsMirrored] = useState(false);
  const [hideCues, setHideCues] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [checkedShots, setCheckedShots] = useState<Record<string, boolean>>({});
  const [copiedShotList, setCopiedShotList] = useState(false);

  const originalScriptRef = useRef<string>(scriptText);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const floatScrollRef = useRef<number>(0);
  const savedScrollPosRef = useRef<number>(0);

  useEffect(() => {
    setLiveScript(scriptText);
    setDraftScript(scriptText);
  }, [scriptText]);

  const activeScriptForMetrics = activeMode === 'edit' ? draftScript : liveScript;
  const { blocks, shotList, spokenWordCount } = useMemo(
    () => parseScript(activeScriptForMetrics),
    [activeScriptForMetrics]
  );

  const hasUnsavedChanges = draftScript !== liveScript;
  const hasEditedFromOriginal = liveScript !== originalScriptRef.current || draftScript !== originalScriptRef.current;

  function restoreScrollPosition() {
    window.requestAnimationFrame(() => {
      const el = scrollContainerRef.current;
      if (!el) return;
      el.scrollTop = savedScrollPosRef.current;
      floatScrollRef.current = savedScrollPosRef.current;
      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      setProgressPct(Math.round((el.scrollTop / maxScroll) * 100));
    });
  }

  function enterEditMode() {
    if (scrollContainerRef.current) {
      savedScrollPosRef.current = scrollContainerRef.current.scrollTop;
    }
    setIsPlaying(false);
    setCountdown(null);
    setDraftScript(liveScript);
    setActiveMode('edit');
  }

  function handleCommitEdits(returnToPrompter = true) {
    const cleaned = draftScript;
    setLiveScript(cleaned);
    if (cleaned !== scriptText) {
      onSaveScript?.(cleaned);
    }
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
    if (returnToPrompter) {
      setActiveMode('prompter');
      restoreScrollPosition();
    }
  }

  function handleCancelEdits() {
    setDraftScript(liveScript);
    setActiveMode('prompter');
    restoreScrollPosition();
  }

  function handleResetToOriginal() {
    setDraftScript(originalScriptRef.current);
  }

  const estimatedSeconds = Math.max(15, Math.round((spokenWordCount / 130) * 60));
  const estMinutesLabel =
    estimatedSeconds >= 60
      ? `${Math.floor(estimatedSeconds / 60)}m ${estimatedSeconds % 60}d`
      : `${estimatedSeconds} dtk`;

  // Lock background page scroll while modal is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // 3-2-1 Countdown timer before auto-scroll starts
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      setIsPlaying(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  // Smooth requestAnimationFrame auto-scroller
  useEffect(() => {
    if (!isPlaying || activeMode !== 'prompter') return;
    const container = scrollContainerRef.current;
    if (!container) return;

    floatScrollRef.current = container.scrollTop;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // Pixels per second calibrated cleanly across speed 1.0 - 10.0
      const pxPerSec = speed * 26;
      const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
      if (maxScroll <= 0) {
        setIsPlaying(false);
        return;
      }

      // Respect manual user scroll jumps smoothly
      if (Math.abs(container.scrollTop - floatScrollRef.current) > 12) {
        floatScrollRef.current = container.scrollTop;
      }

      floatScrollRef.current = Math.min(maxScroll, floatScrollRef.current + pxPerSec * dt);
      container.scrollTop = floatScrollRef.current;
      setProgressPct(Math.round((floatScrollRef.current / maxScroll) * 100));

      if (floatScrollRef.current >= maxScroll - 1) {
        setIsPlaying(false);
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, speed, activeMode]);

  function handleTogglePlay() {
    if (countdown !== null) {
      setCountdown(null);
      return;
    }
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (useCountdown) {
      setCountdown(3);
    } else {
      setIsPlaying(true);
    }
  }

  function handleResetTop() {
    setIsPlaying(false);
    setCountdown(null);
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
      floatScrollRef.current = 0;
      setProgressPct(0);
    }
  }

  // Keyboard shortcuts for hands-free filming (Space, Arrows, R, M, Esc) + Ctrl/Cmd+S in Edit mode
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (activeMode === 'edit') {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          handleCommitEdits(true);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          handleCancelEdits();
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (activeMode !== 'prompter') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSpeed((s) => Math.min(10, Number((s + 0.5).toFixed(1))));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSpeed((s) => Math.max(1, Number((s - 0.5).toFixed(1))));
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleResetTop();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setIsMirrored((m) => !m);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function handleCopyShotList() {
    const lines = [
      `SHOT LIST & CUE SYUTING — ${title}`,
      `Estimasi Durasi Bicara: ~${estMinutesLabel} (${spokenWordCount} kata)`,
      '',
      ...(shotList.length > 0
        ? shotList.map(
            (s, i) => `${String(i + 1).padStart(2, '0')}. [${s.tag}] (${s.section}) — ${s.description}`
          )
        : blocks
            .filter((b) => b.kind === 'heading')
            .map((b, i) => `${String(i + 1).padStart(2, '0')}. [CHAPTER] ${b.text}`)),
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedShotList(true);
    setTimeout(() => setCopiedShotList(false), 1800);
  }

  const maxWidthClass =
    widthMode === 'narrow'
      ? 'max-w-xl'
      : widthMode === 'wide'
      ? 'max-w-5xl'
      : 'max-w-3xl';

  const checkedCount = Object.values(checkedShots).filter(Boolean).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Teleprompter: ${title}`}
      className="fixed inset-0 z-[100] bg-[#070C15] text-white flex flex-col select-none"
    >
      {/* Top Studio Control Bar */}
      <header className="bg-[#0F1B2E] border-b border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="inline-flex p-0.5 bg-[#070C15] border border-white/10 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => {
                if (activeMode === 'edit' && hasUnsavedChanges) {
                  handleCommitEdits(true);
                } else {
                  setActiveMode('prompter');
                  restoreScrollPosition();
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeMode === 'prompter'
                  ? 'bg-[#E87D1E] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ListVideo className="w-3.5 h-3.5" />
              <span>Teleprompter</span>
            </button>
            <button
              type="button"
              onClick={enterEditMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeMode === 'edit'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Naskah</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeMode === 'edit' && hasUnsavedChanges) {
                  handleCommitEdits(false);
                }
                if (scrollContainerRef.current) {
                  savedScrollPosRef.current = scrollContainerRef.current.scrollTop;
                }
                setIsPlaying(false);
                setActiveMode('shotlist');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeMode === 'shotlist'
                  ? 'bg-[#1A7A62] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Shot List ({shotList.length})</span>
            </button>
          </div>

          <div className="min-w-0 hidden md:block">
            <div className="text-xs font-bold text-white truncate max-w-xs lg:max-w-md flex items-center gap-2">
              <span className="truncate">{title}</span>
              {savedNotice && (
                <span className="text-[11px] font-mono text-[#5EEAD4] shrink-0">
                  ✓ Tersimpan ke naskah utama
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              {subtitle ? `${subtitle} · ` : ''}~{estMinutesLabel} ({spokenWordCount} kata bicara)
            </div>
          </div>
        </div>

        {/* Center/Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {activeMode === 'prompter' && (
            <>
              <button
                type="button"
                onClick={handleTogglePlay}
                className={`inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-bold rounded-lg whitespace-nowrap transition-colors ${
                  isPlaying
                    ? 'bg-[#DF5B42] hover:bg-[#C94B33] text-white'
                    : 'bg-[#1A7A62] hover:bg-[#14634F] text-white'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Jeda</span>
                  </>
                ) : countdown !== null ? (
                  <>
                    <Timer className="w-3.5 h-3.5" />
                    <span>Batal ({countdown})</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Mulai</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetTop}
                title="Kembali ke awal (R)"
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/15 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Awal</span>
              </button>

              {/* Speed Control */}
              <div className="inline-flex items-center gap-1.5 h-8 px-2.5 bg-white/5 border border-white/10 rounded-lg text-xs">
                <span className="text-slate-400 hidden sm:inline">Speed</span>
                <button
                  type="button"
                  onClick={() => setSpeed((s) => Math.max(1, Number((s - 0.4).toFixed(1))))}
                  aria-label="Kurangi kecepatan"
                  className="p-0.5 text-slate-300 hover:text-white"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono font-bold text-[#5EEAD4] w-8 text-center tabular-nums">
                  {speed.toFixed(1)}
                </span>
                <button
                  type="button"
                  onClick={() => setSpeed((s) => Math.min(10, Number((s + 0.4).toFixed(1))))}
                  aria-label="Tambah kecepatan"
                  className="p-0.5 text-slate-300 hover:text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Font Size Control */}
              <div className="inline-flex items-center gap-1.5 h-8 px-2.5 bg-white/5 border border-white/10 rounded-lg text-xs">
                <span className="text-slate-400 hidden sm:inline">Font</span>
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.max(26, f - 4))}
                  aria-label="Kecilkan font"
                  className="p-0.5 text-slate-300 hover:text-white"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono font-bold text-white w-7 text-center tabular-nums">
                  {fontSize}
                </span>
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.min(68, f + 4))}
                  aria-label="Besarkan font"
                  className="p-0.5 text-slate-300 hover:text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Width Selector */}
              <div className="hidden lg:inline-flex p-0.5 bg-white/5 border border-white/10 rounded-lg text-[11px]">
                {(
                  [
                    { id: 'narrow', label: 'Sempit' },
                    { id: 'medium', label: 'Sedang' },
                    { id: 'wide', label: 'Lebar' },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWidthMode(w.id)}
                    className={`px-2 py-1 rounded font-semibold transition-colors ${
                      widthMode === w.id ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>

              {/* Hide Cues Toggle */}
              <button
                type="button"
                onClick={() => setHideCues((v) => !v)}
                title="Sembunyikan arahan B-Roll/Visual agar hanya teks bicara yang tampil"
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  hideCues
                    ? 'bg-[#1A7A62]/30 text-[#5EEAD4] border-[#1A7A62]'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:text-white'
                }`}
              >
                {hideCues ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{hideCues ? 'Teks Saja' : 'Tampil Cue'}</span>
              </button>

              {/* Mirror Mode Toggle */}
              <button
                type="button"
                onClick={() => setIsMirrored((m) => !m)}
                title="Mirror horizontal untuk kaca teleprompter fisik (M)"
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  isMirrored
                    ? 'bg-[#E87D1E]/30 text-[#F59E3F] border-[#E87D1E]'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:text-white'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mirror</span>
              </button>

              {/* Countdown Toggle */}
              <button
                type="button"
                onClick={() => setUseCountdown((c) => !c)}
                title="Hitung mundur 3 detik sebelum mulai"
                className={`hidden sm:inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  useCountdown
                    ? 'bg-white/15 text-white border-white/25'
                    : 'bg-white/5 text-slate-400 border-white/10'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                <span>3s</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Teleprompter"
            className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-slate-200 bg-white/10 hover:bg-[#DF5B42] rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Tutup</span>
          </button>
        </div>
      </header>

      {/* Progress Line */}
      {activeMode === 'prompter' && (
        <div className="h-1 bg-white/10 w-full shrink-0">
          <div
            className="h-full bg-[#E87D1E] transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Body Area */}
      {activeMode === 'prompter' ? (
        <div className="relative flex-1 overflow-hidden">
          {/* Eye-Line Reading Focus Guide (Right near webcam/phone lens height ~28% from top) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[26%] z-10 flex items-center justify-between px-3 sm:px-6"
          >
            <div className="w-3 h-3 rotate-45 border-t-2 border-r-2 border-[#E87D1E]" />
            <div className="flex-1 mx-3 border-t border-dashed border-[#E87D1E]/35" />
            <div className="w-3 h-3 rotate-45 border-b-2 border-l-2 border-[#E87D1E]" />
          </div>

          {/* Countdown Overlay */}
          {countdown !== null && (
            <div className="absolute inset-0 z-20 bg-[#070C15]/80 flex flex-col items-center justify-center gap-2 pointer-events-none">
              <div className="text-8xl sm:text-9xl font-black font-mono text-[#E87D1E] tabular-nums">
                {countdown}
              </div>
              <p className="text-sm text-slate-300 font-medium">
                Lihat lurus ke lensa kamera...
              </p>
            </div>
          )}

          {/* Scrolling Script Container */}
          <div
            ref={scrollContainerRef}
            onClick={handleTogglePlay}
            onScroll={() => {
              const el = scrollContainerRef.current;
              if (!el) return;
              const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
              setProgressPct(Math.round((el.scrollTop / maxScroll) * 100));
            }}
            className="h-full overflow-y-auto px-5 sm:px-10 cursor-pointer"
          >
            <div
              className={`${maxWidthClass} mx-auto pt-[26vh] pb-[65vh] space-y-6 transition-transform ${
                isMirrored ? '-scale-x-100' : ''
              }`}
            >
              {blocks.map((block) => {
                if (block.kind === 'cue') {
                  if (hideCues) return null;
                  return (
                    <div
                      key={block.id}
                      className="px-4 py-2.5 rounded-xl bg-[#F59E3F]/10 border border-[#F59E3F]/35 text-[#F59E3F] font-mono text-sm sm:text-base leading-snug"
                    >
                      <span className="font-bold mr-2">[{block.tag}]</span>
                      <span>{block.text}</span>
                    </div>
                  );
                }

                if (block.kind === 'heading') {
                  return (
                    <div
                      key={block.id}
                      className="pt-4 pb-1 border-b border-white/15 text-[#5EEAD4] font-mono font-bold text-base sm:text-lg tracking-wide uppercase"
                    >
                      {block.text}
                    </div>
                  );
                }

                const rendered = renderSpokenWithInlineCues(block.text, hideCues);
                if (typeof rendered === 'string' && !rendered) return null;

                return (
                  <p
                    key={block.id}
                    style={{ fontSize: `${fontSize}px`, lineHeight: 1.42 }}
                    className="font-semibold text-white tracking-tight"
                  >
                    {rendered}
                  </p>
                );
              })}

              <div className="pt-12 text-center font-mono text-xs text-slate-500 uppercase tracking-widest">
                — Akhir Naskah —
              </div>
            </div>
          </div>

          {/* Subtle Bottom Shortcuts Footer */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-4">
            <div className="px-3.5 py-1.5 rounded-full bg-[#0F1B2E]/90 border border-white/10 text-[11px] font-mono text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Klik layar / Spasi: Play-Jeda</span>
              <span>·</span>
              <span>↑/↓: Speed</span>
              <span>·</span>
              <span>R: Awal</span>
              <span>·</span>
              <span>M: Mirror</span>
              <span>·</span>
              <span>Progres: {progressPct}%</span>
            </div>
          </div>
        </div>
      ) : activeMode === 'edit' ? (
        /* Inline Dark-Studio Script Editor (Auto-Syncs Back to Main Script) */
        <div className="flex-1 overflow-y-auto bg-[#0A1220] p-4 sm:p-8 select-text flex flex-col">
          <div className="max-w-4xl w-full mx-auto flex-1 flex flex-col space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Sesuaikan Kata &amp; Intonasi Naskah
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Perubahan otomatis tersimpan ke naskah utama &amp; kembali ke posisi baca terakhir · Estimasi bicara:{' '}
                  <strong className="font-mono text-[#5EEAD4]">
                    ~{estMinutesLabel} ({spokenWordCount} kata)
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {hasEditedFromOriginal && (
                  <button
                    type="button"
                    onClick={handleResetToOriginal}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/15 rounded-lg whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset ke Awal</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCancelEdits}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/15 rounded-lg whitespace-nowrap"
                >
                  <span>Batal</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCommitEdits(true)}
                  className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan &amp; Lanjut Baca</span>
                </button>
              </div>
            </div>

            <div className="text-xs text-slate-400 bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 leading-relaxed">
              <strong className="text-[#F59E3F]">Tips Intonasi:</strong> Tekan Enter untuk membuat jeda napas antar kalimat. Tulis arahan adegan di dalam tanda kurung seperti{' '}
              <code className="text-[#5EEAD4]">[B-ROLL: tunjukkan hasil foto]</code> agar otomatis tampil sebagai badge &amp; masuk ke Shot List. Tekan{' '}
              <code className="text-white">Ctrl/Cmd + S</code> untuk langsung simpan &amp; baca lagi.
            </div>

            <textarea
              aria-label="Edit naskah teleprompter"
              value={draftScript}
              onChange={(e) => setDraftScript(e.target.value)}
              autoFocus
              className="flex-1 min-h-[380px] w-full p-4 sm:p-5 bg-[#0F1B2E] border border-white/15 focus:border-[#E87D1E] focus:outline-none rounded-xl text-base sm:text-lg text-white leading-relaxed font-sans resize-none"
            />
          </div>
        </div>
      ) : (
        /* Shot List & Filming Checklist Tab */
        <div className="flex-1 overflow-y-auto bg-[#0A1220] p-5 sm:p-8 select-text">
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Shot List &amp; Checklist Syuting — {title}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Estimasi durasi bicara ~{estMinutesLabel} ({spokenWordCount} kata) ·{' '}
                  {checkedCount}/{shotList.length} shot selesai direkam
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyShotList}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
              >
                {copiedShotList ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Shot List Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Shot List</span>
                  </>
                )}
              </button>
            </div>

            {shotList.length === 0 ? (
              <div className="p-8 bg-white/5 border border-white/10 rounded-xl text-center space-y-2">
                <p className="text-sm font-semibold text-white">
                  Belum ada tag cue [B-ROLL] / [VISUAL] / [TEKS LAYAR] di naskah ini
                </p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Tip: Naskah yang dibuat dengan format Script YouTube atau Script Reels/Shorts di SEO Studio otomatis menyertakan cue B-Roll dan Teks Layar yang muncul di daftar ini.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {shotList.map((shot, idx) => {
                  const done = Boolean(checkedShots[shot.id]);
                  return (
                    <button
                      key={shot.id}
                      type="button"
                      onClick={() =>
                        setCheckedShots((prev) => ({ ...prev, [shot.id]: !prev[shot.id] }))
                      }
                      className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3 ${
                        done
                          ? 'bg-[#1A7A62]/15 border-[#1A7A62]/45 opacity-75'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {done ? (
                        <CheckSquare className="w-4 h-4 text-[#5EEAD4] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                          <span className="text-slate-400">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F59E3F]/15 text-[#F59E3F] font-bold">
                            {shot.tag}
                          </span>
                          <span className="text-[#5EEAD4] truncate">{shot.section}</span>
                        </div>
                        <p
                          className={`text-sm leading-relaxed ${
                            done ? 'line-through text-slate-400' : 'text-white'
                          }`}
                        >
                          {shot.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
