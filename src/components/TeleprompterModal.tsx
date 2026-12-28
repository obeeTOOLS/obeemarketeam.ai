import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AudioLines,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ClipboardList,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  ListVideo,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
  Save,
  Smartphone,
  Square,
  Timer,
  Unplug,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useRef, useState } from 'react';
import { auth } from '../lib/firebase';
import {
  closeRemoteSession,
  createRemoteSession,
  resolveActiveWorkspaceIdForUser,
  subscribeRemoteSession,
  updateRemoteHostState,
  type TeleprompterPlaylistSummary,
  type TeleprompterRemoteSession,
} from '../lib/teleprompterRemote';
import type { BrandBrain, OutputLanguage } from '../shared/marketingTypes';
import { BRollDirectorPanel } from './BRollDirectorPanel';
import { VoiceoverStudioPanel } from './VoiceoverStudioPanel';

export type TeleprompterStudioTab = 'prompter' | 'edit' | 'shotlist' | 'broll' | 'voiceover';

interface TeleprompterModalProps {
  title: string;
  subtitle?: string;
  scriptText: string;
  brand?: BrandBrain;
  language?: OutputLanguage;
  initialTab?: TeleprompterStudioTab;
  workspaceId?: string | null;
  activeScriptId?: string;
  playlistItems?: TeleprompterPlaylistSummary[];
  onSelectPlaylistItem?: (scriptId: string) => void;
  onSaveScript?: (updatedScript: string) => void;
  onClose: () => void;
}

type ScriptRole = 'hook' | 'body' | 'cta';
type ScriptAlign = 'left' | 'center' | 'right' | 'justify';

interface ParsedBlock {
  id: string;
  kind: 'heading' | 'cue' | 'spoken';
  text: string;
  tag?: string;
  role: ScriptRole;
}

interface ShotListItem {
  id: string;
  section: string;
  tag: string;
  description: string;
}

const TELEPROMPTER_SPEED_STORAGE_KEY = 'marketeam_teleprompter_speed_v1';
const TELEPROMPTER_ALIGN_STORAGE_KEY = 'marketeam_teleprompter_align_v1';
const DEFAULT_TELEPROMPTER_SPEED = 1.6;
const MIN_TELEPROMPTER_SPEED = 0.4;
const MAX_TELEPROMPTER_SPEED = 10.0;
const SPEED_STEP = 0.2;

function loadSavedSpeed(): number {
  try {
    const raw = window.localStorage.getItem(TELEPROMPTER_SPEED_STORAGE_KEY);
    if (!raw) return DEFAULT_TELEPROMPTER_SPEED;
    const parsed = Number.parseFloat(raw);
    if (Number.isFinite(parsed) && parsed >= MIN_TELEPROMPTER_SPEED && parsed <= MAX_TELEPROMPTER_SPEED) {
      return Number(parsed.toFixed(1));
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_TELEPROMPTER_SPEED;
}

function loadSavedAlign(): ScriptAlign {
  try {
    const raw = window.localStorage.getItem(TELEPROMPTER_ALIGN_STORAGE_KEY);
    if (raw === 'left' || raw === 'center' || raw === 'right' || raw === 'justify') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'left';
}

const CUE_LINE_REGEX =
  /^\s*(?:\[(B-?ROLL|VISUAL|TEKS\s*LAYAR|ON-?SCREEN(?:\s*TEXT)?|AUDIO|SFX|MUSIC|KAMERA|CAMERA|SHOT|CUT(?:\s*TO)?|TRANSISI|TRANSITION)\s*:?\s*([^\]]*)\]|(?:B-?ROLL|Visual|Teks\s*Layar|On-?Screen\s*Text|Arahan\s*Visual|Kamera|Shot|Audio|SFX)\s*:\s*(.+))$/i;

const INLINE_CUE_REGEX =
  /(\[(?:B-?ROLL|VISUAL|TEKS\s*LAYAR|ON-?SCREEN(?:\s*TEXT)?|AUDIO|SFX|KAMERA|CAMERA|SHOT|CUT(?:\s*TO)?|TRANSISI|PAUSE|JEDA|EKSPRESI)[^\]]*\])/gi;

const CTA_SECTION_REGEX =
  /\b(cta|call[\s-]*to[\s-]*action|penutup|outro|closing|ajakan|tutup|aksi)\b/i;

const HOOK_SECTION_REGEX =
  /\b(hook|pembuka|opening|intro|teaser|0:00|0-3|0–3|0-5|0–5|3\s*detik)\b/i;

const INLINE_CTA_HINT_REGEX =
  /\b(komentar|komen|follow|subscribe|klik|link\s*(?:di\s*)?bio|save|simpan|share|bagikan|dm\b|hubungi|daftar|tulis\s*di\s*(?:kolom\s*)?komentar|yuk\s*(?:mulai|coba|cek))\b/i;

const ROLE_BRACKET_PREFIX_REGEX =
  /^\s*\[(HOOK|OPENING|PEMBUKA|INTRO|BODY|ISI|VALUE|NARASI|CTA|CALL[\s-]*TO[\s-]*ACTION|PENUTUP|OUTRO|CLOSING)\s*(?::\s*([^\]]*))?\]\s*(.*)$/i;

const ROLE_COLON_PREFIX_REGEX =
  /^\s*(?:\*\*)?(HOOK(?:\s*\([^)]*\))?|ANGLE\s+HOOK|OPENING(?:\s*3\s*DETIK)?|PEMBUKA|BODY(?:\s*\([^)]*\))?|ISI(?:\s*UTAMA)?|PRIMARY\s+TEXT|SCRIPT\s+LENGKAP(?:\s*\([^)]*\))?|CTA(?:\s*PENUTUP|\s*BUTTON|\s*\([^)]*\))?|PRIMARY\s+CTA|CALL[\s-]*TO[\s-]*ACTION|PENUTUP|OUTRO|CLOSING)(?:\*\*)?\s*:\s*(?:\*\*)?(.*)$/i;

function detectRoleFromLabel(label: string): ScriptRole {
  if (CTA_SECTION_REGEX.test(label)) return 'cta';
  if (HOOK_SECTION_REGEX.test(label)) return 'hook';
  return 'body';
}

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
  let currentRole: ScriptRole = 'body';
  let hasExplicitHook = false;
  let hasExplicitCta = false;
  let spokenWordCount = 0;

  const pushSpokenBlock = (idx: number, rawSpoken: string, role: ScriptRole) => {
    const cleaned = cleanSpokenMarkdown(rawSpoken);
    if (!cleaned) return;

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
      role,
    });
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed || /^---+$/.test(trimmed)) return;

    // Heading / Chapter / Timestamp header
    if (
      /^#{1,4}\s+/.test(trimmed) ||
      /^\*\*(?:Chapter|Bagian|Segmen|Scene|Beat|Hook|Pembuka|Opening|Intro|Body|Isi|Poin|Solusi|CTA|Call\s*to\s*Action|Penutup|Outro|Closing|\d{1,2}:\d{2})[^*]*\*\*\s*:?$/i.test(
        trimmed
      )
    ) {
      const cleanHeading = trimmed
        .replace(/^#{1,4}\s+/, '')
        .replace(/\*\*/g, '')
        .replace(/:\s*$/, '')
        .trim();
      const headingRole = detectRoleFromLabel(cleanHeading);
      currentSection = cleanHeading;
      currentRole = headingRole;
      if (headingRole === 'hook') hasExplicitHook = true;
      if (headingRole === 'cta') hasExplicitCta = true;
      blocks.push({
        id: `b_${idx}`,
        kind: 'heading',
        text: cleanHeading,
        role: headingRole,
      });
      return;
    }

    // Role bracket prefix: [HOOK] ..., [HOOK: ...], [BODY] ..., [CTA] ...
    const roleBracketMatch = trimmed.match(ROLE_BRACKET_PREFIX_REGEX);
    if (roleBracketMatch) {
      const rawTag = roleBracketMatch[1].trim();
      const insideText = (roleBracketMatch[2] || '').trim();
      const trailingText = (roleBracketMatch[3] || '').trim();
      const role = detectRoleFromLabel(rawTag);
      if (role === 'hook') hasExplicitHook = true;
      if (role === 'cta') hasExplicitCta = true;

      const combinedSpoken = [insideText, trailingText].filter(Boolean).join(' ').trim();
      if (combinedSpoken) {
        currentSection = rawTag.toUpperCase();
        pushSpokenBlock(idx, combinedSpoken, role);
        // After an inline [HOOK] line, subsequent unlabelled lines flow naturally into body
        currentRole = role === 'hook' ? 'body' : role;
      } else {
        currentSection = rawTag.toUpperCase();
        currentRole = role;
        blocks.push({
          id: `b_${idx}`,
          kind: 'heading',
          text: rawTag.toUpperCase(),
          role,
        });
      }
      return;
    }

    // Role colon prefix: HOOK: ..., BODY: ..., CTA: ..., OPENING: ..., PENUTUP: ...
    const roleColonMatch = trimmed.match(ROLE_COLON_PREFIX_REGEX);
    if (roleColonMatch) {
      const rawLabel = roleColonMatch[1].trim();
      const restText = (roleColonMatch[2] || '').trim();
      const role = detectRoleFromLabel(rawLabel);
      if (role === 'hook') hasExplicitHook = true;
      if (role === 'cta') hasExplicitCta = true;

      if (restText) {
        currentSection = rawLabel;
        pushSpokenBlock(idx, restText, role);
        currentRole = role === 'hook' ? 'body' : role;
      } else {
        currentSection = rawLabel;
        currentRole = role;
        blocks.push({
          id: `b_${idx}`,
          kind: 'heading',
          text: rawLabel,
          role,
        });
      }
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
        role: currentRole,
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
    pushSpokenBlock(idx, trimmed, currentRole);
  });

  // Smart fallback for plain scripts without explicit Hook / CTA markers
  const spokenBlocks = blocks.filter((b) => b.kind === 'spoken');
  if (!hasExplicitHook && !hasExplicitCta) {
    if (spokenBlocks.length >= 3) {
      spokenBlocks[0].role = 'hook';
      spokenBlocks[spokenBlocks.length - 1].role = 'cta';
    } else if (spokenBlocks.length === 2) {
      spokenBlocks[0].role = 'hook';
      spokenBlocks[1].role = 'cta';
    }
  } else if (hasExplicitHook && !hasExplicitCta && spokenBlocks.length >= 3) {
    const lastSpoken = spokenBlocks[spokenBlocks.length - 1];
    if (lastSpoken.role === 'body' && INLINE_CTA_HINT_REGEX.test(lastSpoken.text)) {
      lastSpoken.role = 'cta';
    }
  } else if (!hasExplicitHook && hasExplicitCta && spokenBlocks.length >= 2) {
    if (spokenBlocks[0].role === 'body') {
      spokenBlocks[0].role = 'hook';
    }
  }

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
  brand,
  language,
  initialTab = 'prompter',
  workspaceId,
  activeScriptId = '',
  playlistItems = [],
  onSelectPlaylistItem,
  onSaveScript,
  onClose,
}: TeleprompterModalProps) {
  const [activeMode, setActiveMode] = useState<TeleprompterStudioTab>(initialTab);
  const [liveScript, setLiveScript] = useState(scriptText);
  const [draftScript, setDraftScript] = useState(scriptText);
  const [savedNotice, setSavedNotice] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [useCountdown, setUseCountdown] = useState(true);
  const [speed, setSpeed] = useState<number>(() => loadSavedSpeed()); // 0.4 - 10.0, default 1.6
  const [textAlign, setTextAlign] = useState<ScriptAlign>(() => loadSavedAlign());
  const [fontSize, setFontSize] = useState(44); // 26 - 68 px
  const [widthMode, setWidthMode] = useState<'narrow' | 'medium' | 'wide'>('medium');
  const [isMirrored, setIsMirrored] = useState(false);
  const [hideCues, setHideCues] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [checkedShots, setCheckedShots] = useState<Record<string, boolean>>({});
  const [copiedShotList, setCopiedShotList] = useState(false);
  const [recordedIds, setRecordedIds] = useState<string[]>([]);
  const [topicSwitchToast, setTopicSwitchToast] = useState<string | null>(null);

  // Cross-Device Phone Remote Control State
  const [remoteModalOpen, setRemoteModalOpen] = useState(false);
  const [remoteSessionInfo, setRemoteSessionInfo] = useState<{
    workspaceId: string;
    sessionId: string;
    shortCode: string;
    shareUrl: string;
  } | null>(null);
  const [remoteQrDataUrl, setRemoteQrDataUrl] = useState<string | null>(null);
  const [remoteCreating, setRemoteCreating] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [remoteDeviceLabel, setRemoteDeviceLabel] = useState('');
  const [copiedRemoteUrl, setCopiedRemoteUrl] = useState(false);

  const resolvedWorkspaceId =
    workspaceId || resolveActiveWorkspaceIdForUser(auth.currentUser?.uid);
  const activeRemoteRef = useRef<{ workspaceId: string; sessionId: string } | null>(null);
  const lastProcessedCommandIdRef = useRef<string>('');
  const lastSyncedProgressRef = useRef<number>(-1);
  const lastProgressSyncAtRef = useRef<number>(0);
  const discreteSyncTimerRef = useRef<number | null>(null);
  const topicToastTimerRef = useRef<number | null>(null);
  const remoteActionHandlerRef = useRef<(session: TeleprompterRemoteSession) => void>(() => {});
  const prevScriptIdRef = useRef<string>(activeScriptId);

  useEffect(() => {
    try {
      window.localStorage.setItem(TELEPROMPTER_SPEED_STORAGE_KEY, speed.toFixed(1));
    } catch {
      // Ignore storage write errors
    }
  }, [speed]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TELEPROMPTER_ALIGN_STORAGE_KEY, textAlign);
    } catch {
      // Ignore storage write errors
    }
  }, [textAlign]);

  const originalScriptRef = useRef<string>(scriptText);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const floatScrollRef = useRef<number>(0);
  const savedScrollPosRef = useRef<number>(0);

  useEffect(() => {
    setLiveScript(scriptText);
    setDraftScript(scriptText);
  }, [scriptText]);

  // Auto-reset scroll & playback smoothly when switching to another topic in batch filming
  useEffect(() => {
    if (!activeScriptId || activeScriptId === prevScriptIdRef.current) return;
    prevScriptIdRef.current = activeScriptId;
    originalScriptRef.current = scriptText;
    setIsPlaying(false);
    setCountdown(null);
    setCheckedShots({});
    savedScrollPosRef.current = 0;
    floatScrollRef.current = 0;
    setProgressPct(0);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
    setTopicSwitchToast(title);
    if (topicToastTimerRef.current !== null) {
      window.clearTimeout(topicToastTimerRef.current);
    }
    topicToastTimerRef.current = window.setTimeout(() => {
      setTopicSwitchToast(null);
    }, 2200);
  }, [activeScriptId, scriptText, title]);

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

  function handleNudgeScroll(deltaPx: number) {
    const container = scrollContainerRef.current;
    if (!container) return;
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const nextTop = Math.min(maxScroll, Math.max(0, container.scrollTop + deltaPx));
    container.scrollTo({ top: nextTop, behavior: 'smooth' });
    floatScrollRef.current = nextTop;
    if (maxScroll > 0) {
      setProgressPct(Math.round((nextTop / maxScroll) * 100));
    }
  }

  // Keep latest remote command handler ref synchronized with live React state
  remoteActionHandlerRef.current = (incoming: TeleprompterRemoteSession) => {
    setRemoteConnected(incoming.remoteConnected);
    setRemoteDeviceLabel(incoming.remoteDeviceLabel || '');

    if (
      !incoming.commandId ||
      incoming.commandType === 'none' ||
      incoming.commandId === lastProcessedCommandIdRef.current
    ) {
      return;
    }
    lastProcessedCommandIdRef.current = incoming.commandId;

    if (activeMode !== 'prompter') {
      setActiveMode('prompter');
    }

    switch (incoming.commandType) {
      case 'toggle_play':
        handleTogglePlay();
        break;
      case 'play':
        if (!isPlaying && countdown === null) {
          if (useCountdown) setCountdown(3);
          else setIsPlaying(true);
        }
        break;
      case 'pause':
        setCountdown(null);
        setIsPlaying(false);
        break;
      case 'reset_top':
        handleResetTop();
        break;
      case 'nudge_up':
        handleNudgeScroll(-180);
        break;
      case 'nudge_down':
        handleNudgeScroll(180);
        break;
      case 'set_speed': {
        const parsed = Number.parseFloat(incoming.commandValue);
        if (Number.isFinite(parsed)) {
          setSpeed(
            Math.min(
              MAX_TELEPROMPTER_SPEED,
              Math.max(MIN_TELEPROMPTER_SPEED, Number(parsed.toFixed(1)))
            )
          );
        }
        break;
      }
      case 'set_font': {
        const parsed = Number.parseInt(incoming.commandValue, 10);
        if (Number.isFinite(parsed)) {
          setFontSize(Math.min(68, Math.max(26, parsed)));
        }
        break;
      }
      case 'set_align': {
        const v = incoming.commandValue;
        if (v === 'left' || v === 'center' || v === 'right' || v === 'justify') {
          setTextAlign(v);
        }
        break;
      }
      case 'toggle_mirror':
        setIsMirrored((m) => !m);
        break;
      case 'toggle_cues':
        setHideCues((v) => !v);
        break;
      case 'toggle_countdown':
        setUseCountdown((c) => !c);
        break;
      case 'toggle_focus':
        setFocusMode((f) => !f);
        setRemoteModalOpen(false);
        break;
      case 'switch_script': {
        const targetId = incoming.commandValue.trim();
        if (targetId && onSelectPlaylistItem) {
          onSelectPlaylistItem(targetId);
        }
        break;
      }
      case 'toggle_recorded': {
        const targetId = incoming.commandValue.trim() || activeScriptId;
        if (targetId) {
          setRecordedIds((prev) =>
            prev.includes(targetId)
              ? prev.filter((id) => id !== targetId)
              : [...prev, targetId].slice(0, 30)
          );
        }
        break;
      }
      default:
        break;
    }
  };

  async function handleOpenRemotePairing() {
    setRemoteModalOpen(true);
    setRemoteError(null);
    if (remoteSessionInfo) return;
    if (!resolvedWorkspaceId || !auth.currentUser) {
      setRemoteError(
        'Masuk ke Cloud Sync (akun Google) di bilah atas terlebih dahulu agar HP & Tablet dapat terhubung real-time.'
      );
      return;
    }

    setRemoteCreating(true);
    try {
      const created = await createRemoteSession(resolvedWorkspaceId, {
        scriptTitle: title,
        activeScriptId,
        playlistItems,
        recordedIds,
        isPlaying,
        countdown,
        speed,
        fontSize,
        textAlign,
        isMirrored,
        hideCues,
        useCountdown,
        focusMode,
        progressPct,
      });
      const info = {
        workspaceId: resolvedWorkspaceId,
        sessionId: created.sessionId,
        shortCode: created.shortCode,
        shareUrl: created.shareUrl,
      };
      activeRemoteRef.current = {
        workspaceId: info.workspaceId,
        sessionId: info.sessionId,
      };
      lastProcessedCommandIdRef.current = '';
      lastSyncedProgressRef.current = progressPct;
      lastProgressSyncAtRef.current = Date.now();
      setRemoteSessionInfo(info);

      try {
        const qrUrl = await QRCode.toDataURL(info.shareUrl, {
          width: 240,
          margin: 2,
          color: { dark: '#070C15', light: '#FFFFFF' },
        });
        setRemoteQrDataUrl(qrUrl);
      } catch {
        setRemoteQrDataUrl(null);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err ?? '');
      if (raw.includes('permission-denied')) {
        setRemoteError(
          'Akses Remote ditolak. Pastikan Anda masuk dengan akun Google terverifikasi dan Cloud Sync sudah aktif.'
        );
      } else {
        setRemoteError('Gagal membuat sesi Remote. Pastikan perangkat online lalu coba lagi.');
      }
    } finally {
      setRemoteCreating(false);
    }
  }

  async function handleDisconnectRemote() {
    const active = activeRemoteRef.current;
    activeRemoteRef.current = null;
    setRemoteSessionInfo(null);
    setRemoteQrDataUrl(null);
    setRemoteConnected(false);
    setRemoteDeviceLabel('');
    setRemoteError(null);
    setRemoteModalOpen(false);
    if (active) {
      await closeRemoteSession(active.workspaceId, active.sessionId);
    }
  }

  // Subscribe to incoming commands from Phone Remote
  useEffect(() => {
    if (!remoteSessionInfo) return;
    const unsubscribe = subscribeRemoteSession(
      remoteSessionInfo.workspaceId,
      remoteSessionInfo.sessionId,
      (incoming) => {
        if (!incoming || !incoming.active) return;
        remoteActionHandlerRef.current(incoming);
      }
    );
    return () => unsubscribe();
  }, [remoteSessionInfo]);

  // Push discrete Host state changes to Phone Remote (short 80ms coalesce)
  useEffect(() => {
    if (!remoteSessionInfo) return;
    if (discreteSyncTimerRef.current !== null) {
      window.clearTimeout(discreteSyncTimerRef.current);
    }
    discreteSyncTimerRef.current = window.setTimeout(() => {
      lastSyncedProgressRef.current = progressPct;
      lastProgressSyncAtRef.current = Date.now();
      void updateRemoteHostState(remoteSessionInfo.workspaceId, remoteSessionInfo.sessionId, {
        scriptTitle: title,
        activeScriptId,
        playlistItems,
        recordedIds,
        isPlaying,
        countdown,
        speed,
        fontSize,
        textAlign,
        isMirrored,
        hideCues,
        useCountdown,
        focusMode,
        progressPct,
      }).catch(() => {
        // Non-blocking transient network error
      });
    }, 80);
    return () => {
      if (discreteSyncTimerRef.current !== null) {
        window.clearTimeout(discreteSyncTimerRef.current);
      }
    };
  }, [
    remoteSessionInfo,
    title,
    activeScriptId,
    playlistItems,
    recordedIds,
    isPlaying,
    countdown,
    speed,
    fontSize,
    textAlign,
    isMirrored,
    hideCues,
    useCountdown,
    focusMode,
  ]);

  // Throttled progress sync (max once per 2.5s and only on >=3% delta) to save Firestore quota
  useEffect(() => {
    if (!remoteSessionInfo) return;
    const now = Date.now();
    const delta = Math.abs(progressPct - lastSyncedProgressRef.current);
    if (delta < 3 || now - lastProgressSyncAtRef.current < 2500) return;
    lastSyncedProgressRef.current = progressPct;
    lastProgressSyncAtRef.current = now;
    void updateRemoteHostState(remoteSessionInfo.workspaceId, remoteSessionInfo.sessionId, {
      scriptTitle: title,
      activeScriptId,
      playlistItems,
      recordedIds,
      isPlaying,
      countdown,
      speed,
      fontSize,
      textAlign,
      isMirrored,
      hideCues,
      useCountdown,
      focusMode,
      progressPct,
    }).catch(() => {
      // Non-blocking
    });
  }, [
    remoteSessionInfo,
    progressPct,
    title,
    activeScriptId,
    playlistItems,
    recordedIds,
    isPlaying,
    countdown,
    speed,
    fontSize,
    textAlign,
    isMirrored,
    hideCues,
    useCountdown,
    focusMode,
  ]);

  // Clean up active Firestore remote session when Teleprompter closes
  useEffect(() => {
    return () => {
      if (activeRemoteRef.current) {
        const { workspaceId: wsId, sessionId: sId } = activeRemoteRef.current;
        activeRemoteRef.current = null;
        void closeRemoteSession(wsId, sId);
      }
    };
  }, []);

  // Keyboard & Bluetooth Presenter Clicker shortcuts (Space, Enter, MediaPlayPause, PageUp/Down, Arrows, Home, R, F, M, Esc)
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
        if (remoteModalOpen) {
          e.preventDefault();
          setRemoteModalOpen(false);
          return;
        }
        if (focusMode) {
          e.preventDefault();
          setFocusMode(false);
          return;
        }
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (activeMode === 'broll' && (tag === 'INPUT' || tag === 'TEXTAREA')) {
          return;
        }
        e.preventDefault();
        onClose();
        return;
      }
      if (activeMode !== 'prompter' || remoteModalOpen) return;

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space' || e.key === 'Enter' || e.key === 'MediaPlayPause') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'PageUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        handleNudgeScroll(-180);
      } else if (e.key === 'PageDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleNudgeScroll(180);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSpeed((s) => Math.min(MAX_TELEPROMPTER_SPEED, Number((s + SPEED_STEP).toFixed(1))));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSpeed((s) => Math.max(MIN_TELEPROMPTER_SPEED, Number((s - SPEED_STEP).toFixed(1))));
      } else if (e.key === 'Home' || e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleResetTop();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setIsMirrored((m) => !m);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFocusMode((f) => !f);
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

  const spokenAlignClass =
    textAlign === 'center'
      ? 'text-center'
      : textAlign === 'right'
      ? 'text-right'
      : textAlign === 'justify'
      ? 'text-justify'
      : 'text-left';

  const structuralAlignClass =
    textAlign === 'center'
      ? 'text-center'
      : textAlign === 'right'
      ? 'text-right'
      : 'text-left';

  const checkedCount = Object.values(checkedShots).filter(Boolean).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Teleprompter: ${title}`}
      className="fixed inset-0 z-[100] bg-[#070C15] text-white flex flex-col select-none"
    >
      {/* Top Studio Control Bar (Hidden in Focus Mode for pure camera-lens reading space) */}
      {!(activeMode === 'prompter' && focusMode) && (
      <header className="bg-[#0F1B2E] border-b border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0 max-w-full">
          <div className="inline-flex p-0.5 bg-[#070C15] border border-white/10 rounded-lg max-w-full overflow-x-auto">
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
                setActiveMode('broll');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeMode === 'broll'
                  ? 'bg-[#E87D1E] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Clapperboard className="w-3.5 h-3.5" />
              <span>B-Roll Flow</span>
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
                setActiveMode('voiceover');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeMode === 'voiceover'
                  ? 'bg-[#1A7A62] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <AudioLines className="w-3.5 h-3.5" />
              <span>Voiceover AI</span>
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

              {/* Compact Tablet Playlist Switcher (when multiple topics in queue) */}
              {playlistItems.length > 1 && onSelectPlaylistItem && (() => {
                const curIdx = playlistItems.findIndex((it) => it.id === activeScriptId);
                const prevTopic = curIdx > 0 ? playlistItems[curIdx - 1] : null;
                const nextTopic =
                  curIdx >= 0 && curIdx < playlistItems.length - 1
                    ? playlistItems[curIdx + 1]
                    : null;
                const isDone = Boolean(activeScriptId && recordedIds.includes(activeScriptId));
                return (
                  <div className="inline-flex items-center gap-1 h-8 px-1.5 bg-white/5 border border-white/10 rounded-lg text-xs">
                    <button
                      type="button"
                      disabled={!prevTopic}
                      onClick={() => prevTopic && onSelectPlaylistItem(prevTopic.id)}
                      title={prevTopic ? `Topik sebelumnya: ${prevTopic.title}` : 'Topik pertama'}
                      aria-label="Topik sebelumnya"
                      className="p-0.5 text-slate-300 hover:text-white disabled:opacity-30"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono font-bold text-[#FBBF24] px-1 tabular-nums">
                      {curIdx >= 0 ? curIdx + 1 : 1}/{playlistItems.length}
                    </span>
                    <button
                      type="button"
                      disabled={!nextTopic}
                      onClick={() => nextTopic && onSelectPlaylistItem(nextTopic.id)}
                      title={nextTopic ? `Topik berikutnya: ${nextTopic.title}` : 'Topik terakhir'}
                      aria-label="Topik berikutnya"
                      className="p-0.5 text-slate-300 hover:text-white disabled:opacity-30"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    {activeScriptId && (
                      <button
                        type="button"
                        onClick={() =>
                          setRecordedIds((prev) =>
                            prev.includes(activeScriptId)
                              ? prev.filter((id) => id !== activeScriptId)
                              : [...prev, activeScriptId].slice(0, 30)
                          )
                        }
                        title={isDone ? 'Sudah ditandai selesai take' : 'Tandai topik ini selesai take'}
                        aria-label={isDone ? 'Batalkan tanda selesai take' : 'Tandai topik ini selesai take'}
                        className={`p-0.5 rounded transition-colors ${
                          isDone ? 'text-[#5EEAD4]' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })()}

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
                  onClick={() =>
                    setSpeed((s) => Math.max(MIN_TELEPROMPTER_SPEED, Number((s - SPEED_STEP).toFixed(1))))
                  }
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
                  onClick={() =>
                    setSpeed((s) => Math.min(MAX_TELEPROMPTER_SPEED, Number((s + SPEED_STEP).toFixed(1))))
                  }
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

              {/* Text Alignment Control */}
              <div
                role="group"
                aria-label="Perataan teks naskah"
                className="inline-flex items-center h-8 p-0.5 bg-white/5 border border-white/10 rounded-lg"
              >
                {(
                  [
                    { id: 'left', label: 'Rata Kiri', Icon: AlignLeft },
                    { id: 'center', label: 'Rata Tengah', Icon: AlignCenter },
                    { id: 'right', label: 'Rata Kanan', Icon: AlignRight },
                    { id: 'justify', label: 'Rata Kiri-Kanan', Icon: AlignJustify },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTextAlign(id)}
                    title={label}
                    aria-label={label}
                    aria-pressed={textAlign === id}
                    className={`p-1.5 rounded transition-colors ${
                      textAlign === id ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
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

              {/* Focus Mode (Clean Fullscreen Reading) */}
              <button
                type="button"
                onClick={() => setFocusMode(true)}
                title="Mode Fokus — sembunyikan bilah kontrol agar layar 100% bersih untuk syuting (F)"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border bg-white/5 text-slate-200 border-white/10 hover:bg-white/15 hover:text-white transition-colors whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Fokus</span>
              </button>

              {/* Cross-Device Phone Remote Pairing Button */}
              <button
                type="button"
                onClick={() => void handleOpenRemotePairing()}
                title="Kendalikan Teleprompter dari HP Anda via QR Code (tanpa beranjak dari kursi)"
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap ${
                  remoteConnected
                    ? 'bg-[#1A7A62]/30 text-[#5EEAD4] border-[#1A7A62]'
                    : remoteSessionInfo
                    ? 'bg-[#E87D1E]/25 text-[#FBBF24] border-[#E87D1E]'
                    : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                }`}
              >
                {remoteConnected ? (
                  <span className="w-2 h-2 rounded-full bg-[#34D399] animate-pulse" />
                ) : (
                  <Smartphone className="w-3.5 h-3.5" />
                )}
                <span>{remoteConnected ? 'Remote Aktif' : 'Remote HP'}</span>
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
      )}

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
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="relative flex-1 min-h-0 overflow-hidden">
            {/* Subtle Floating Controls ONLY in Focus Mode */}
            {focusMode && (
              <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
                {remoteConnected && (
                  <button
                    type="button"
                    onClick={() => void handleOpenRemotePairing()}
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#0F1B2E]/80 hover:bg-[#0F1B2E] border border-[#1A7A62]/60 text-[11px] font-mono font-semibold text-[#5EEAD4] transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#34D399] animate-pulse" />
                    <span>Remote</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFocusMode(false)}
                  title="Tampilkan kembali bilah kontrol (F / Esc)"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#0F1B2E]/75 hover:bg-[#0F1B2E] border border-white/15 text-xs font-semibold text-slate-200 hover:text-white transition-colors"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Keluar Fokus</span>
                </button>
              </div>
            )}

            {/* Brief Topic Switch Confirmation Banner (especially useful in Focus Mode) */}
            {topicSwitchToast && (
              <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 max-w-md px-4 py-2 rounded-xl bg-[#0F1B2E]/95 border border-[#E87D1E]/60 shadow-lg flex items-center gap-2 text-xs text-white">
                <ListVideo className="w-4 h-4 text-[#F59E3F] shrink-0" />
                <span className="truncate font-bold">{topicSwitchToast}</span>
              </div>
            )}

            {/* Top & Bottom Soft Fade Masks for Clean Text Entry/Exit */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-8 z-10 bg-gradient-to-b from-[#070C15] to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-10 z-10 bg-gradient-to-t from-[#070C15] to-transparent"
            />

            {/* Eye-Line Reading Focus Guide (Right near webcam/phone lens height ~24% from top) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-[24%] z-10 flex items-center justify-between px-3 sm:px-6"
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
                className={`${maxWidthClass} mx-auto pt-[24vh] pb-[68vh] space-y-6 transition-transform ${
                  isMirrored ? '-scale-x-100' : ''
                }`}
              >
                {blocks.map((block, index) => {
                  if (block.kind === 'cue') {
                    if (hideCues) return null;
                    return (
                      <div
                        key={block.id}
                        className={`px-4 py-2.5 rounded-xl bg-[#F59E3F]/10 border border-[#F59E3F]/35 text-[#F59E3F] font-mono text-sm sm:text-base leading-snug ${structuralAlignClass}`}
                      >
                        <span className="font-bold mr-2">[{block.tag}]</span>
                        <span>{block.text}</span>
                      </div>
                    );
                  }

                  if (block.kind === 'heading') {
                    const headingRoleClass =
                      block.role === 'hook'
                        ? 'border-[#FBBF24]/30 text-[#FBBF24]'
                        : block.role === 'cta'
                        ? 'border-[#34D399]/30 text-[#34D399]'
                        : 'border-white/15 text-[#5EEAD4]';
                    return (
                      <div
                        key={block.id}
                        className={`pt-4 pb-1 border-b font-mono font-bold text-base sm:text-lg tracking-wide uppercase ${headingRoleClass} ${structuralAlignClass}`}
                      >
                        {block.text}
                      </div>
                    );
                  }

                  const rendered = renderSpokenWithInlineCues(block.text, hideCues);
                  if (typeof rendered === 'string' && !rendered) return null;

                  const prevBlock = index > 0 ? blocks[index - 1] : null;
                  const showRoleLabel =
                    (!prevBlock || prevBlock.role !== block.role) &&
                    !(prevBlock && prevBlock.kind === 'heading' && prevBlock.role === block.role);

                  const spokenColorClass =
                    block.role === 'hook'
                      ? 'text-[#FBBF24]'
                      : block.role === 'cta'
                      ? 'text-[#34D399]'
                      : 'text-white';

                  const roleLabelMeta =
                    block.role === 'hook'
                      ? { label: 'HOOK', cls: 'text-[#FBBF24] border-[#FBBF24]/40 bg-[#FBBF24]/10' }
                      : block.role === 'cta'
                      ? { label: 'CTA', cls: 'text-[#34D399] border-[#34D399]/40 bg-[#34D399]/10' }
                      : { label: 'BODY', cls: 'text-slate-300 border-white/20 bg-white/5' };

                  return (
                    <div key={block.id} className="space-y-2">
                      {showRoleLabel && (
                        <div className={structuralAlignClass}>
                          <span
                            className={`inline-block px-2 py-0.5 rounded border font-mono text-[11px] font-bold tracking-widest uppercase ${roleLabelMeta.cls}`}
                          >
                            {roleLabelMeta.label}
                          </span>
                        </div>
                      )}
                      <p
                        style={{ fontSize: `${fontSize}px`, lineHeight: 1.42 }}
                        className={`font-semibold tracking-tight ${spokenColorClass} ${spokenAlignClass}`}
                      >
                        {rendered}
                      </p>
                    </div>
                  );
                })}

                <div className="pt-12 text-center font-mono text-xs text-slate-500 uppercase tracking-widest">
                  — Akhir Naskah —
                </div>
              </div>
            </div>
          </div>

          {/* Dedicated Non-Overlapping Bottom Legend & Shortcut Bar (Hidden in Focus Mode) */}
          {!focusMode && (
            <footer className="shrink-0 bg-[#0F1B2E] border-t border-white/10 px-4 py-1.5 text-[11px] font-mono text-slate-300 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#FBBF24]" />
                <span className="text-[#FBBF24] font-semibold">Hook</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-white" />
                <span className="text-white font-semibold">Body</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#34D399]" />
                <span className="text-[#34D399] font-semibold">CTA</span>
              </span>
              <span className="text-slate-600">|</span>
              <span>Spasi / Clicker: Play-Jeda</span>
              <span className="hidden md:inline">·</span>
              <span className="hidden md:inline">PgUp/PgDn: Mundur/Maju</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">↑/↓: Speed</span>
              <span>·</span>
              <span>F: Fokus</span>
              <span>·</span>
              <span className="tabular-nums text-white font-semibold">Progres: {progressPct}%</span>
            </footer>
          )}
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
              <strong className="text-[#F59E3F]">Tips Intonasi &amp; Warna:</strong> Tekan Enter untuk membuat jeda napas antar kalimat. Gunakan awalan{' '}
              <code className="text-[#FBBF24]">[HOOK]</code>, <code className="text-white">[BODY]</code>, dan{' '}
              <code className="text-[#34D399]">[CTA]</code> untuk mengatur warna teks otomatis. Tulis arahan adegan seperti{' '}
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
      ) : activeMode === 'broll' ? (
        <BRollDirectorPanel
          title={title}
          subtitle={subtitle}
          scriptText={liveScript}
          brand={brand}
          language={language}
        />
      ) : activeMode === 'voiceover' ? (
        <VoiceoverStudioPanel
          title={title}
          subtitle={subtitle}
          scriptText={liveScript}
          brand={brand}
          language={language}
        />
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

      {/* Cross-Device Phone Remote Pairing Modal */}
      {remoteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Remote Teleprompter HP"
          onClick={() => setRemoteModalOpen(false)}
          className="fixed inset-0 z-[120] bg-[#04070D]/80 backdrop-blur-sm flex items-center justify-center p-4 select-text"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0F1B2E] border border-white/15 rounded-2xl shadow-2xl overflow-hidden text-white"
          >
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#E87D1E]/20 border border-[#E87D1E]/45 flex items-center justify-center text-[#F59E3F]">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Remote HP Teleprompter</h2>
                  <p className="text-[11px] text-slate-400">
                    Kendalikan Play, Speed, Font &amp; Fokus dari kursi syuting
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRemoteModalOpen(false)}
                aria-label="Tutup jendela remote"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {remoteCreating ? (
                <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-300">
                  <Loader2 className="w-7 h-7 text-[#E87D1E] animate-spin" />
                  <span className="text-xs font-medium">Menyiapkan koneksi Remote real-time...</span>
                </div>
              ) : remoteError ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-[#DF5B42]/15 border border-[#DF5B42]/45 text-xs text-[#FCA5A5] leading-relaxed">
                    {remoteError}
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300 space-y-1.5">
                    <div className="font-bold text-white">Tetap Bisa Pakai Clicker Bluetooth!</div>
                    <p className="text-slate-400 leading-relaxed">
                      Presenter clicker / keyboard Bluetooth langsung aktif tanpa login: Spasi/Enter (Play-Jeda), PageUp/PageDown (Mundur/Maju), ↑/↓ (Speed), F (Mode Fokus).
                    </p>
                  </div>
                </div>
              ) : remoteSessionInfo ? (
                <>
                  {/* Connection Status Bar */}
                  <div
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                      remoteConnected
                        ? 'bg-[#1A7A62]/20 border-[#1A7A62]/50 text-[#5EEAD4]'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {remoteConnected ? (
                        <span className="w-2 h-2 rounded-full bg-[#34D399] animate-pulse" />
                      ) : (
                        <Radio className="w-3.5 h-3.5 text-[#F59E3F]" />
                      )}
                      <span>
                        {remoteConnected
                          ? `Terhubung: ${remoteDeviceLabel || 'HP Remote'}`
                          : 'Scan QR dengan kamera HP Anda'}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] tracking-wider text-white bg-white/10 px-2 py-0.5 rounded">
                      {remoteSessionInfo.shortCode}
                    </span>
                  </div>

                  {/* Crisp High-Contrast QR Code Card */}
                  <div className="flex flex-col items-center gap-3 py-2">
                    {remoteQrDataUrl ? (
                      <div className="p-3 bg-white rounded-2xl shadow-lg">
                        <img
                          src={remoteQrDataUrl}
                          alt={`QR Code Remote Teleprompter ${remoteSessionInfo.shortCode}`}
                          className="w-48 h-48 block"
                        />
                      </div>
                    ) : (
                      <div className="w-48 h-48 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-xs text-slate-400 text-center px-4">
                        Gunakan tombol Salin Link di bawah untuk membuka di HP
                      </div>
                    )}
                    <p className="text-[11px] text-slate-400 text-center max-w-xs leading-relaxed">
                      Buka kamera HP → arahkan ke QR di atas. Pastikan HP login dengan akun Google yang sama dengan Tablet ini.
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(remoteSessionInfo.shareUrl);
                          setCopiedRemoteUrl(true);
                          window.setTimeout(() => setCopiedRemoteUrl(false), 1800);
                        }}
                        className="h-10 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5"
                      >
                        {copiedRemoteUrl ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#5EEAD4]" />
                            <span>Link Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Link</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRemoteModalOpen(false);
                          setFocusMode(true);
                        }}
                        className="h-10 px-3 rounded-xl bg-[#1A7A62] hover:bg-[#14634F] text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Siap Syuting</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDisconnectRemote()}
                      className="w-full h-9 rounded-xl bg-white/5 hover:bg-[#DF5B42]/20 border border-white/10 hover:border-[#DF5B42]/50 text-xs font-medium text-slate-300 hover:text-[#FCA5A5] inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Unplug className="w-3.5 h-3.5" />
                      <span>Putuskan Sesi Remote</span>
                    </button>
                  </div>

                  <div className="pt-2 border-t border-white/10 text-[11px] text-slate-400 flex items-center justify-between gap-2">
                    <span>Juga mendukung Clicker Bluetooth (Spasi · PgUp/PgDn · ↑/↓)</span>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
