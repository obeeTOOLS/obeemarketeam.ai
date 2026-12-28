import {
  AudioLines,
  Download,
  Eraser,
  Loader2,
  Mic,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  User,
  Users,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { requestTextToAudioVoiceover } from '../lib/apiClient';
import {
  VOICEOVER_STYLE_PRESETS,
  VOICEOVER_VOICES,
  type BrandBrain,
  type OutputLanguage,
  type VoiceoverDialogueTurn,
  type VoiceoverMode,
  type VoiceoverStylePreset,
  type VoiceoverVoiceName,
} from '../shared/marketingTypes';

interface VoiceoverStudioPanelProps {
  title: string;
  subtitle?: string;
  scriptText: string;
  brand?: BrandBrain;
  language?: OutputLanguage;
}

interface GeneratedVoiceoverTake {
  id: string;
  blobUrl: string;
  filename: string;
  voiceSummary: string;
  durationSec: number;
  byteLength: number;
  createdAtLabel: string;
  mode: VoiceoverMode;
  previewExcerpt: string;
}

const NON_SPOKEN_LINE_REGEX =
  /^\s*(?:\[(?:B-?ROLL|VISUAL|TEKS\s*LAYAR|ON-?SCREEN(?:\s*TEXT)?|AUDIO|SFX|MUSIC|KAMERA|CAMERA|SHOT|CUT(?:\s*TO)?|TRANSISI|TRANSITION)\b[^\]]*\]|(?:B-?ROLL|Visual|Visual\s+Direction|Teks\s*Layar|On-?Screen\s*Text|Arahan\s*Visual|Kamera|Camera|Shot|Audio|SFX|Music|Hashtags?|Keywords?|Targeting)\s*:.*|#{1,6}\s+.*)$/i;

const INLINE_NON_SPOKEN_REGEX =
  /\[(?:B-?ROLL|VISUAL(?:\s+CUE)?|TEKS\s*LAYAR|ON-?SCREEN(?:\s*TEXT)?|AUDIO|SFX|MUSIC|KAMERA|CAMERA|SHOT|CUT(?:\s*TO)?|TRANSISI|PAUSE|JEDA|EKSPRESI|HOOK|BODY|ISI|VALUE|NARASI|CTA|CALL[\s-]*TO[\s-]*ACTION|INTRO|OUTRO|OPENING|CLOSING|PEMBUKA|PENUTUP|SLIDE\s*\d+|POIN\s*\d+|PART\s*\d+|SCENE\s*\d+)[^\]]*\]/gi;

const LEADING_ROLE_LABEL_REGEX =
  /^(?:\*\*)?(?:SLIDE\s*\d+|POIN\s*\d+|HOOK(?:\s*\([^)]*\))?|ANGLE\s+HOOK|OPENING(?:\s*3\s*DETIK)?|PEMBUKA|BODY(?:\s*\([^)]*\))?|ISI(?:\s*UTAMA)?|PRIMARY\s+TEXT|SCRIPT\s+LENGKAP(?:\s*\([^)]*\))?|CTA(?:\s*PENUTUP|\s*BUTTON|\s*\([^)]*\))?|PRIMARY\s+CTA|CALL[\s-]*TO[\s-]*ACTION|PENUTUP|OUTRO|CLOSING|HEADLINE|CAPTION)(?:\*\*)?\s*[:\-–]\s*/i;

export function extractSpokenNarrationFromScript(rawScript: string): string {
  const mainBody = rawScript
    .replace(/\r\n/g, '\n')
    .split(/\n*(?:VISUAL\s+DIRECTION|HASHTAGS|TARGETING|KEYWORDS)\s*:/i)[0]
    .trim();

  const cleanedLines: string[] = [];
  for (const rawLine of mainBody.split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed || /^---+$/.test(trimmed)) continue;
    if (NON_SPOKEN_LINE_REGEX.test(trimmed)) continue;
    if (
      /^\*\*(?:Chapter|Bagian|Segmen|Scene|Beat|Hook|Pembuka|Opening|Intro|Body|Isi|Poin|Solusi|CTA|Call\s*to\s*Action|Penutup|Outro|Closing|\d{1,2}:\d{2})[^*]*\*\*\s*:?$/i.test(
        trimmed
      )
    ) {
      continue;
    }

    const cleaned = trimmed
      .replace(INLINE_NON_SPOKEN_REGEX, ' ')
      .replace(LEADING_ROLE_LABEL_REGEX, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^[-*•]\s+/, '')
      .replace(/^>\s+/, '')
      .replace(/#\S+/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length >= 2) {
      cleanedLines.push(cleaned);
    }
  }

  return cleanedLines.join('\n\n').slice(0, 4400);
}

function buildInitialDialogueTurnsFromNarration(narration: string): VoiceoverDialogueTurn[] {
  const chunks = narration
    .split(/\n+/)
    .flatMap((para) => {
      const trimmed = para.trim();
      if (!trimmed) return [];
      if (trimmed.length > 180) {
        return trimmed
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter(Boolean);
      }
      return [trimmed];
    })
    .filter((c) => c.length >= 4)
    .slice(0, 12);

  if (chunks.length >= 2) {
    return chunks.map((text, idx) => ({
      speaker: idx % 2 === 0 ? 'A' : 'B',
      text,
    }));
  }

  return [
    {
      speaker: 'A',
      text:
        chunks[0] ||
        'Halo semuanya! Pernah nggak sih kamu merasa sudah rutin bikin konten tapi hasilnya belum maksimal?',
    },
    {
      speaker: 'B',
      text: 'Betul banget, seringnya bukan soal rajin atau tidaknya, tapi strategi hook dan pesan utamanya yang belum kena.',
    },
  ];
}

function base64ToWavBlobUrl(base64: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

function formatDurationBadge(seconds: number): string {
  const s = Math.max(1, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function slugifyFilename(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42) || 'voiceover'
  );
}

export function VoiceoverStudioPanel({
  title,
  subtitle,
  scriptText,
  brand,
  language = 'id',
}: VoiceoverStudioPanelProps) {
  const cleanedFromScript = useMemo(
    () => extractSpokenNarrationFromScript(scriptText),
    [scriptText]
  );

  const [mode, setMode] = useState<VoiceoverMode>('single');
  const [narrationText, setNarrationText] = useState<string>(cleanedFromScript);
  const [voiceName, setVoiceName] = useState<VoiceoverVoiceName>('Kore');
  const [secondaryVoiceName, setSecondaryVoiceName] = useState<VoiceoverVoiceName>('Puck');
  const [speakerAName, setSpeakerAName] = useState<string>('Host');
  const [speakerBName, setSpeakerBName] = useState<string>('Partner');
  const [dialogueTurns, setDialogueTurns] = useState<VoiceoverDialogueTurn[]>(() =>
    buildInitialDialogueTurnsFromNarration(cleanedFromScript)
  );
  const [stylePreset, setStylePreset] = useState<VoiceoverStylePreset>(
    brand?.toneOfVoice?.style ? 'brand-voice' : 'reels-energetic'
  );
  const [customStyleDirection, setCustomStyleDirection] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [takes, setTakes] = useState<GeneratedVoiceoverTake[]>([]);
  const [activeTakeId, setActiveTakeId] = useState<string | null>(null);

  const blobUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      blobUrlsRef.current = [];
    };
  }, []);

  const wordCount = useMemo(() => {
    const source =
      mode === 'single'
        ? narrationText
        : dialogueTurns.map((t) => t.text).join(' ');
    const words = source.trim().split(/\s+/).filter(Boolean);
    return words.length;
  }, [mode, narrationText, dialogueTurns]);

  const charCount = useMemo(() => {
    if (mode === 'single') return narrationText.trim().length;
    return dialogueTurns.reduce((sum, t) => sum + t.text.trim().length, 0);
  }, [mode, narrationText, dialogueTurns]);

  const estReadSeconds = Math.max(1, Math.round((wordCount / 145) * 60));

  const activeTake = useMemo(
    () => takes.find((t) => t.id === activeTakeId) ?? takes[0] ?? null,
    [takes, activeTakeId]
  );

  async function handleGenerateAudio() {
    if (isGenerating) return;
    setError(null);

    if (mode === 'single' && narrationText.trim().length < 3) {
      setError('Tulis atau ambil teks narasi minimal 3 karakter terlebih dahulu.');
      return;
    }
    if (mode === 'dual') {
      const validTurns = dialogueTurns.filter((t) => t.text.trim().length > 0);
      if (validTurns.length < 2) {
        setError('Mode 2 Pembicara membutuhkan minimal 2 baris dialog yang terisi.');
        return;
      }
    }
    if (charCount > 4500) {
      setError('Teks melebihi batas 4.500 karakter per sesi audio. Pecah menjadi 2 bagian agar hasil tetap jernih.');
      return;
    }

    setIsGenerating(true);
    try {
      const res = await requestTextToAudioVoiceover({
        mode,
        text: mode === 'single' ? narrationText.trim() : undefined,
        voiceName,
        secondaryVoiceName: mode === 'dual' ? secondaryVoiceName : undefined,
        speakerAName: mode === 'dual' ? speakerAName : undefined,
        speakerBName: mode === 'dual' ? speakerBName : undefined,
        dialogueTurns:
          mode === 'dual'
            ? dialogueTurns
                .map((t) => ({ speaker: t.speaker, text: t.text.trim() }))
                .filter((t) => t.text.length > 0)
            : undefined,
        stylePreset,
        customStyleDirection: customStyleDirection.trim() || undefined,
        brand,
        language,
      });

      const blobUrl = base64ToWavBlobUrl(res.data.audioBase64);
      blobUrlsRef.current.push(blobUrl);

      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const excerptRaw =
        mode === 'single'
          ? narrationText.trim()
          : dialogueTurns
              .map((t) => t.text.trim())
              .filter(Boolean)
              .join(' · ');

      const newTake: GeneratedVoiceoverTake = {
        id: `take_${Date.now()}`,
        blobUrl,
        filename: `voiceover-${slugifyFilename(title)}-${voiceName.toLowerCase()}.wav`,
        voiceSummary: res.data.voiceSummary,
        durationSec: res.data.estimatedDurationSec,
        byteLength: res.data.byteLength,
        createdAtLabel: timeLabel,
        mode,
        previewExcerpt:
          excerptRaw.length > 90 ? `${excerptRaw.slice(0, 90).trim()}…` : excerptRaw,
      };

      setTakes((prev) => {
        const next = [newTake, ...prev];
        if (next.length > 4) {
          const removed = next.slice(4);
          removed.forEach((r) => URL.revokeObjectURL(r.blobUrl));
          return next.slice(0, 4);
        }
        return next;
      });
      setActiveTakeId(newTake.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat audio voiceover. Coba ulangi beberapa saat lagi.'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleDownloadTake(take: GeneratedVoiceoverTake) {
    const link = document.createElement('a');
    link.href = take.blobUrl;
    link.download = take.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleAddDialogueTurn() {
    if (dialogueTurns.length >= 24) return;
    const lastSpeaker = dialogueTurns[dialogueTurns.length - 1]?.speaker ?? 'B';
    setDialogueTurns((prev) => [
      ...prev,
      { speaker: lastSpeaker === 'A' ? 'B' : 'A', text: '' },
    ]);
  }

  function handleUpdateDialogueTurn(idx: number, patch: Partial<VoiceoverDialogueTurn>) {
    setDialogueTurns((prev) =>
      prev.map((turn, i) => (i === idx ? { ...turn, ...patch } : turn))
    );
  }

  function handleRemoveDialogueTurn(idx: number) {
    if (dialogueTurns.length <= 2) return;
    setDialogueTurns((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#0A1220] p-4 sm:p-6 select-text">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Studio Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/10">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-[#5EEAD4] text-xs font-semibold">
              <AudioLines className="w-4 h-4 shrink-0" />
              <span>Voiceover AI Studio (Text → Audio .WAV)</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
              {title}
            </h2>
            <p className="text-xs text-slate-400">
              {subtitle ? `${subtitle} · ` : ''}
              Ubah naskah konten atau teks bebas menjadi suara narasi jernih siap tempel ke CapCut, Canva, atau B-Roll video Anda.
            </p>
          </div>

          {/* Mode Toggle: Single vs Dual Speaker */}
          <div className="inline-flex p-1 bg-[#070C15] border border-white/10 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'single'
                  ? 'bg-[#1A7A62] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>1 Pembicara</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('dual')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                mode === 'dual'
                  ? 'bg-[#E87D1E] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>2 Pembicara (Dialog)</span>
            </button>
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Script / Dialogue Editor */}
          <div className="lg:col-span-7 space-y-4">
            {mode === 'single' ? (
              <div className="p-4 bg-[#0F1B2E] border border-white/10 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label
                      htmlFor="vo-single-script"
                      className="text-xs font-bold text-white flex items-center gap-1.5"
                    >
                      <Mic className="w-3.5 h-3.5 text-[#5EEAD4]" />
                      <span>Teks Narasi yang Akan Dibacakan</span>
                    </label>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Tag non-suara seperti [HOOK], [VISUAL], [CTA], dan hashtag otomatis dibersihkan. Anda juga bisa mengetik teks bebas.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNarrationText(cleanedFromScript)}
                      className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#5EEAD4] bg-[#1A7A62]/20 hover:bg-[#1A7A62]/35 border border-[#1A7A62]/40 rounded-lg whitespace-nowrap"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Ambil dari Naskah</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNarrationText('')}
                      className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg whitespace-nowrap"
                    >
                      <Eraser className="w-3 h-3" />
                      <span>Teks Bebas</span>
                    </button>
                  </div>
                </div>

                <textarea
                  id="vo-single-script"
                  rows={10}
                  value={narrationText}
                  onChange={(e) => setNarrationText(e.target.value)}
                  placeholder="Tulis atau tempel teks narasi voiceover di sini... Gunakan tanda titik (.) dan koma (,) untuk jeda napas yang natural."
                  className="w-full p-3.5 bg-[#070C15] border border-white/15 focus:border-[#5EEAD4] focus:outline-none rounded-xl text-sm text-white leading-relaxed resize-y"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                  <span>
                    {wordCount} kata · Estimasi bicara ~{formatDurationBadge(estReadSeconds)}
                  </span>
                  <span className={charCount > 4500 ? 'text-[#FCA5A5] font-bold' : ''}>
                    {charCount.toLocaleString('id-ID')} / 4.500 karakter
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-[#0F1B2E] border border-white/10 rounded-xl space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#F59E3F]" />
                      <span>Skrip Dialog 2 Pembicara (Podcast / Q&amp;A)</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Tips ekspresi: sisipkan <code className="text-[#5EEAD4]">&lt;laugh&gt;</code> atau{' '}
                      <code className="text-[#5EEAD4]">&lt;breath&gt;</code> agar dialog terasa hidup.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDialogueTurns(buildInitialDialogueTurnsFromNarration(cleanedFromScript))
                    }
                    className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#F59E3F] bg-[#E87D1E]/15 hover:bg-[#E87D1E]/25 border border-[#E87D1E]/40 rounded-lg whitespace-nowrap"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Pecah Naskah Jadi Dialog</span>
                  </button>
                </div>

                {/* Speaker Names */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="vo-speaker-a"
                      className="block text-[11px] font-semibold text-[#5EEAD4] mb-1"
                    >
                      Nama Pembicara A ({voiceName})
                    </label>
                    <input
                      id="vo-speaker-a"
                      type="text"
                      value={speakerAName}
                      onChange={(e) => setSpeakerAName(e.target.value)}
                      maxLength={28}
                      className="w-full h-8 px-2.5 bg-[#070C15] border border-white/15 focus:border-[#5EEAD4] focus:outline-none rounded-lg text-xs text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="vo-speaker-b"
                      className="block text-[11px] font-semibold text-[#F59E3F] mb-1"
                    >
                      Nama Pembicara B ({secondaryVoiceName})
                    </label>
                    <input
                      id="vo-speaker-b"
                      type="text"
                      value={speakerBName}
                      onChange={(e) => setSpeakerBName(e.target.value)}
                      maxLength={28}
                      className="w-full h-8 px-2.5 bg-[#070C15] border border-white/15 focus:border-[#F59E3F] focus:outline-none rounded-lg text-xs text-white"
                    />
                  </div>
                </div>

                {/* Turns List */}
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {dialogueTurns.map((turn, idx) => {
                    const isA = turn.speaker === 'A';
                    return (
                      <div
                        key={idx}
                        className="p-2.5 bg-[#070C15] border border-white/10 rounded-xl space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-mono text-slate-500">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateDialogueTurn(idx, { speaker: isA ? 'B' : 'A' })
                              }
                              className={`h-6 px-2.5 text-[11px] font-bold rounded-md border transition-colors ${
                                isA
                                  ? 'bg-[#1A7A62]/25 text-[#5EEAD4] border-[#1A7A62]/50'
                                  : 'bg-[#E87D1E]/25 text-[#F59E3F] border-[#E87D1E]/50'
                              }`}
                            >
                              {isA ? speakerAName || 'Host' : speakerBName || 'Partner'} (klik ganti)
                            </button>
                          </div>
                          {dialogueTurns.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveDialogueTurn(idx)}
                              aria-label={`Hapus baris dialog ${idx + 1}`}
                              className="p-1 text-slate-400 hover:text-[#FCA5A5] rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <textarea
                          rows={2}
                          value={turn.text}
                          onChange={(e) =>
                            handleUpdateDialogueTurn(idx, { text: e.target.value })
                          }
                          placeholder={`Dialog ${isA ? speakerAName || 'Host' : speakerBName || 'Partner'}...`}
                          className="w-full px-2.5 py-2 bg-[#0F1B2E] border border-white/10 focus:border-[#5EEAD4] focus:outline-none rounded-lg text-xs text-white leading-relaxed resize-y"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={dialogueTurns.length >= 24}
                    onClick={handleAddDialogueTurn}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 rounded-lg disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Giliran Dialog</span>
                  </button>
                  <span className="text-[11px] font-mono text-slate-400">
                    {wordCount} kata · ~{formatDurationBadge(estReadSeconds)} · {charCount}/4.500 huruf
                  </span>
                </div>
              </div>
            )}

            {/* Audio Output Player & Take History */}
            <div className="p-4 bg-[#0F1B2E] border border-white/10 rounded-xl space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Volume2 className="w-4 h-4 text-[#5EEAD4]" />
                  <span>Hasil Audio Voiceover</span>
                </div>
                {activeTake && (
                  <button
                    type="button"
                    onClick={() => handleDownloadTake(activeTake)}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Audio (.WAV)</span>
                  </button>
                )}
              </div>

              {activeTake ? (
                <div className="p-3.5 bg-[#070C15] border border-[#1A7A62]/40 rounded-xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#5EEAD4]">
                      {activeTake.voiceSummary}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      Durasi ~{formatDurationBadge(activeTake.durationSec)} ·{' '}
                      {formatFileSize(activeTake.byteLength)} · WAV 24kHz
                    </span>
                  </div>

                  <audio
                    key={activeTake.id}
                    controls
                    src={activeTake.blobUrl}
                    className="w-full h-10"
                  />

                  <p className="text-[11px] text-slate-400 italic truncate">
                    “{activeTake.previewExcerpt}”
                  </p>
                </div>
              ) : (
                <div className="p-6 bg-[#070C15]/70 border border-dashed border-white/15 rounded-xl text-center space-y-1.5">
                  <p className="text-xs font-semibold text-slate-200">
                    Belum ada audio yang dibuat
                  </p>
                  <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                    Pilih karakter suara dan gaya bicara di sebelah kanan, lalu klik{' '}
                    <strong className="text-white">Buat Audio Voiceover</strong> untuk langsung memutar dan mengunduh file <code className="text-[#5EEAD4]">.WAV</code>.
                  </p>
                </div>
              )}

              {takes.length > 1 && (
                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <div className="text-[11px] font-semibold text-slate-400">
                    Riwayat Take Sesi Ini (bandingkan suara lalu unduh yang terbaik):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {takes.map((take, idx) => {
                      const isSelected = activeTake?.id === take.id;
                      return (
                        <div
                          key={take.id}
                          className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                            isSelected
                              ? 'bg-[#1A7A62]/20 border-[#5EEAD4]/50'
                              : 'bg-[#070C15]/60 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveTakeId(take.id)}
                            className="min-w-0 text-left flex-1"
                          >
                            <div className="text-[11px] font-bold text-white truncate">
                              Take #{takes.length - idx} · {take.voiceSummary}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {take.createdAtLabel} · {formatDurationBadge(take.durationSec)} ·{' '}
                              {formatFileSize(take.byteLength)}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadTake(take)}
                            title="Unduh take ini"
                            aria-label="Unduh take voiceover ini"
                            className="p-1.5 text-slate-300 hover:text-[#5EEAD4] rounded-md bg-white/5 hover:bg-white/10 shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Voice Persona, Style & Generate CTA */}
          <div className="lg:col-span-5 space-y-4">
            {/* Voice Selection */}
            <div className="p-4 bg-[#0F1B2E] border border-white/10 rounded-xl space-y-3">
              <div className="text-xs font-bold text-white">
                {mode === 'dual'
                  ? `1. Karakter Suara ${speakerAName || 'Host'} (Pembicara A)`
                  : '1. Pilih Karakter Suara'}
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {VOICEOVER_VOICES.map((v) => {
                  const selected = voiceName === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVoiceName(v.id)}
                      className={`p-2.5 rounded-lg border text-left transition-colors flex items-start justify-between gap-2 ${
                        selected
                          ? 'bg-[#1A7A62]/25 border-[#5EEAD4] text-white'
                          : 'bg-[#070C15]/70 border-white/10 text-slate-200 hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold flex items-center gap-2">
                          <span>{v.label}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                            {v.genderLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 mt-0.5">{v.character}</div>
                        <div className="text-[10px] text-slate-400">Cocok: {v.bestFor}</div>
                      </div>
                      {selected && (
                        <span className="text-[10px] font-bold text-[#5EEAD4] shrink-0">
                          Aktif
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {mode === 'dual' && (
                <div className="pt-2.5 border-t border-white/10 space-y-2">
                  <label
                    htmlFor="vo-voice-b"
                    className="block text-xs font-bold text-[#F59E3F]"
                  >
                    Karakter Suara {speakerBName || 'Partner'} (Pembicara B)
                  </label>
                  <select
                    id="vo-voice-b"
                    value={secondaryVoiceName}
                    onChange={(e) =>
                      setSecondaryVoiceName(e.target.value as VoiceoverVoiceName)
                    }
                    className="w-full h-9 px-3 bg-[#070C15] border border-white/15 focus:border-[#F59E3F] focus:outline-none rounded-lg text-xs font-semibold text-white"
                  >
                    {VOICEOVER_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} ({v.genderLabel}) — {v.character}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Style / Intonation Selection */}
            <div className="p-4 bg-[#0F1B2E] border border-white/10 rounded-xl space-y-3">
              <div className="text-xs font-bold text-white">
                2. Gaya Intonasi &amp; Pembawaan
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {VOICEOVER_STYLE_PRESETS.map((preset) => {
                  const selected = stylePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setStylePreset(preset.id)}
                      className={`p-2 rounded-lg border text-left transition-colors ${
                        selected
                          ? 'bg-[#E87D1E]/25 border-[#F59E3F] text-white'
                          : 'bg-[#070C15]/70 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-[11px] font-bold leading-snug">{preset.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>

              {stylePreset === 'brand-voice' && brand?.toneOfVoice?.style && (
                <div className="px-2.5 py-2 bg-[#1A7A62]/15 border border-[#1A7A62]/35 rounded-lg text-[11px] text-[#5EEAD4]">
                  <strong>Brand Brain ({brand.brandName}):</strong> {brand.toneOfVoice.style}
                </div>
              )}

              <div>
                <label
                  htmlFor="vo-custom-direction"
                  className="block text-[11px] font-semibold text-slate-300 mb-1"
                >
                  Arahan Intonasi Tambahan (Opsional)
                </label>
                <input
                  id="vo-custom-direction"
                  type="text"
                  value={customStyleDirection}
                  onChange={(e) => setCustomStyleDirection(e.target.value)}
                  maxLength={200}
                  placeholder="Contoh: Tempo sedang, antusias di 3 detik awal, lembut di penutup"
                  className="w-full h-9 px-3 bg-[#070C15] border border-white/15 focus:border-[#5EEAD4] focus:outline-none rounded-lg text-xs text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-[#7F1D1D]/40 border border-[#EF4444]/50 rounded-xl text-xs text-[#FECACA]">
                {error}
              </div>
            )}

            {/* Primary Generate Button */}
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateAudio}
              className="w-full h-11 px-4 rounded-xl bg-[#E87D1E] hover:bg-[#D26D14] disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-lg"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sedang Membuat Suara Voiceover...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {mode === 'dual'
                      ? 'Buat Audio Dialog 2 Pembicara'
                      : 'Buat Audio Voiceover (.WAV)'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
