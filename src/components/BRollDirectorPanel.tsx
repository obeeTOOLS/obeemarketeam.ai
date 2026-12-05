import {
  Check,
  CheckSquare,
  Clapperboard,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  HelpCircle,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Sparkles,
  Square,
  Subtitles,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { requestBRollDirector } from '../lib/apiClient';
import { CharacterAssetSelectorBar } from './CharacterAssetSelectorBar';
import { PhotoToVideoPromptPanel } from './PhotoToVideoPromptPanel';
import type {
  BRollAspectRatio,
  BRollDirectorOutput,
  BRollInputMode,
  BRollSlotItem,
  BRollVisualStyle,
  BrandBrain,
  OutputLanguage,
} from '../shared/marketingTypes';

interface BRollDirectorPanelProps {
  title: string;
  subtitle?: string;
  scriptText: string;
  brand?: BrandBrain;
  language?: OutputLanguage;
}

type CardPromptTab = 't2v' | 'i2v' | 'id';

const VISUAL_STYLES: Array<{
  id: BRollVisualStyle;
  label: string;
  desc: string;
}> = [
  {
    id: 'cinematic-documentary',
    label: 'Dokumenter Sinematik',
    desc: 'Realistis, BTS praktisi, natural',
  },
  {
    id: 'clean-studio-commercial',
    label: 'Studio Komersial',
    desc: 'Rapi, produk tajam, dolly halus',
  },
  {
    id: 'editorial-lifestyle',
    label: 'Editorial Lifestyle',
    desc: 'Cahaya jendela hangat, suasana modern',
  },
];

function parseSrtStats(raw: string): { cueCount: number; lastTimestamp: string } {
  const matches = Array.from(
    raw.matchAll(
      /(\d{2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,.]\d{3})/g
    )
  );
  if (matches.length === 0) return { cueCount: 0, lastTimestamp: '' };
  const lastEnd = matches[matches.length - 1][2];
  const parts = lastEnd.split(/[:,.]/);
  const hh = Number(parts[0] || 0);
  const mm = Number(parts[1] || 0) + hh * 60;
  const ss = Number(parts[2] || 0);
  return {
    cueCount: matches.length,
    lastTimestamp: `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`,
  };
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r\n/g, '\n');
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function formatEditSheetText(title: string, output: BRollDirectorOutput): string {
  const lines = [
    `EDIT SHEET & GOOGLE FLOW B-ROLL PLAN — ${title}`,
    `Rasio: ${output.aspectRatio} | Sumber: ${output.inputMode === 'srt' ? 'SRT CapCut (Timestamp Akurat)' : 'Naskah Script'} | Total Klip: ${output.slots.length}`,
    `Strategi Pacing: ${output.pacingSummary}`,
    '================================================',
    '',
  ];

  output.slots.forEach((slot) => {
    lines.push(
      `[${slot.clipId}] ${slot.startTime} – ${slot.endTime} (${slot.durationSec} dtk) · ${slot.cameraMotion}`
    );
    lines.push(`• Titik Ucapan A-Roll: "${slot.spokenAnchor}"`);
    lines.push(`• Tujuan Visual: ${slot.visualIntent}`);
    lines.push(
      `• Rekomendasi Mode Flow: ${
        slot.recommendedMode === 'image-to-video'
          ? 'Image-to-Video (Upload foto produk/BTS dulu)'
          : 'Text-to-Video'
      }`
    );
    if (slot.onScreenText) lines.push(`• Teks Layar (CapCut): ${slot.onScreenText}`);
    if (slot.sfxSuggestion) lines.push(`• SFX: ${slot.sfxSuggestion}`);
    lines.push(`• Prompt Google Flow (Text-to-Video): ${slot.flowTextToVideoPromptEn}`);
    lines.push(`• Prompt Google Flow (Image-to-Video): ${slot.flowImageToVideoPromptEn}`);
    lines.push('');
  });

  return lines.join('\n').trim();
}

function downloadEditSheetCsv(title: string, output: BRollDirectorOutput): void {
  const headers = [
    'Clip ID',
    'Start',
    'End',
    'Duration (s)',
    'Spoken A-Roll Anchor',
    'Visual Intent',
    'Camera Motion',
    'Recommended Flow Mode',
    'On-Screen Text',
    'SFX',
    'Google Flow Text-to-Video Prompt (EN)',
    'Google Flow Image-to-Video Prompt (EN)',
    'Visual Summary (ID)',
  ];
  const rows = output.slots.map((slot) =>
    [
      slot.clipId,
      slot.startTime,
      slot.endTime,
      String(slot.durationSec),
      slot.spokenAnchor,
      slot.visualIntent,
      slot.cameraMotion,
      slot.recommendedMode,
      slot.onScreenText,
      slot.sfxSuggestion,
      slot.flowTextToVideoPromptEn,
      slot.flowImageToVideoPromptEn,
      slot.flowPromptId,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
  const link = document.createElement('a');
  link.href = url;
  link.download = `broll-edit-sheet-${slug || 'video'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function BRollDirectorPanel({
  title,
  subtitle,
  scriptText,
  brand,
  language,
}: BRollDirectorPanelProps) {
  const defaultRatio: BRollAspectRatio = /youtube/i.test(`${title} ${subtitle || ''}`)
    ? '16:9'
    : '9:16';

  const [activeMode, setActiveMode] = useState<'script' | 'srt' | 'photo'>('script');
  const inputMode: BRollInputMode = activeMode === 'srt' ? 'srt' : 'script';
  const [srtText, setSrtText] = useState('');
  const [srtFileName, setSrtFileName] = useState('');
  const [showSrtGuide, setShowSrtGuide] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<BRollAspectRatio>(defaultRatio);
  const [visualStyle, setVisualStyle] = useState<BRollVisualStyle>('cinematic-documentary');
  const [customDirection, setCustomDirection] = useState('');
  const [selectedCharacterId, setSelectedCharacterId] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<BRollDirectorOutput | null>(null);
  const [cardTabs, setCardTabs] = useState<Record<string, CardPromptTab>>({});
  const [doneClips, setDoneClips] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedCharacter =
    (brand?.characterAssets ?? []).find((c) => c.id === selectedCharacterId) ?? undefined;

  const srtFileInputRef = useRef<HTMLInputElement | null>(null);

  const srtStats = useMemo(() => parseSrtStats(srtText), [srtText]);
  const scriptWordCount = useMemo(
    () =>
      scriptText
        .replace(/\[[^\]]+\]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length,
    [scriptText]
  );

  const activeSourceText = inputMode === 'srt' ? srtText.trim() : scriptText.trim();
  const doneCount = output
    ? output.slots.filter((s) => Boolean(doneClips[s.clipId])).length
    : 0;

  async function handleSrtFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 300 * 1024) {
      setError('Ukuran file .srt/.txt maksimal 300 KB (hanya file subtitle teks, bukan video).');
      return;
    }
    try {
      const content = await file.text();
      setSrtText(content);
      setSrtFileName(file.name);
      setError(null);
    } catch {
      setError('Gagal membaca file subtitle .srt. Coba tempel isinya secara manual.');
    }
  }

  async function handleGenerate() {
    if (isGenerating) return;
    if (activeSourceText.length < 30) {
      setError(
        inputMode === 'srt'
          ? 'Unggah atau tempel isi file .srt CapCut terlebih dahulu (minimal 30 karakter).'
          : 'Naskah terlalu singkat untuk disusun B-Roll.'
      );
      return;
    }
    setIsGenerating(true);
    setError(null);
    try {
      const res = await requestBRollDirector({
        brand,
        title,
        inputMode,
        sourceText: activeSourceText,
        aspectRatio,
        visualStyle,
        customDirection: customDirection.trim() || undefined,
        characterAsset: selectedCharacter,
        language: language ?? brand?.defaultLanguage ?? 'id',
      });
      setOutput(res.data);
      const initialTabs: Record<string, CardPromptTab> = {};
      res.data.slots.forEach((slot) => {
        initialTabs[slot.clipId] = slot.recommendedMode === 'image-to-video' ? 'i2v' : 't2v';
      });
      setCardTabs(initialTabs);
      setDoneClips({});
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyusun rencana B-Roll & prompt Google Flow.'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleCopy(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1600);
  }

  function getActivePromptForSlot(slot: BRollSlotItem): string {
    const tab = cardTabs[slot.clipId] ?? (slot.recommendedMode === 'image-to-video' ? 'i2v' : 't2v');
    if (tab === 'i2v') return slot.flowImageToVideoPromptEn;
    if (tab === 'id') return slot.flowPromptId;
    return slot.flowTextToVideoPromptEn;
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#0A1220] p-4 sm:p-8 select-text">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/10">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Clapperboard className="w-5 h-5 text-[#F59E3F]" />
              <h2 className="text-base sm:text-lg font-bold text-white">
                AI B-Roll &amp; Google Flow Director
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Susun titik potong B-Roll presisi + prompt siap tempel ke{' '}
              <strong className="text-[#5EEAD4]">Google Flow (AI Pro)</strong> tanpa perlu upload video besar—super ringan di server, default subjek Indonesia, siap dirakit di CapCut / Premiere.
            </p>
          </div>

          <a
            href="https://labs.google/fx/tools/flow"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg whitespace-nowrap shrink-0 transition-colors"
          >
            <span>Buka Google Flow</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#5EEAD4]" />
          </a>
        </div>

        {/* Mode Switcher: Script vs SRT vs Photo-to-Video */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => {
              setActiveMode('script');
              setError(null);
            }}
            className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors ${
              activeMode === 'script'
                ? 'bg-[#1A7A62]/20 border-[#1A7A62] text-white'
                : 'bg-[#0F1B2E] border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <FileText
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                activeMode === 'script' ? 'text-[#5EEAD4]' : 'text-slate-400'
              }`}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold">1. Dari Naskah Aktif</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Petakan detik dari ~{scriptWordCount} kata (~
                {Math.max(15, Math.round((scriptWordCount / 130) * 60))} dtk) tanpa file tambahan.
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => {
              setActiveMode('srt');
              setError(null);
            }}
            className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors ${
              activeMode === 'srt'
                ? 'bg-[#E87D1E]/20 border-[#E87D1E] text-white'
                : 'bg-[#0F1B2E] border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Subtitles
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                activeMode === 'srt' ? 'text-[#F59E3F]' : 'text-slate-400'
              }`}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold">2. Impor .SRT CapCut</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Subtitle `.srt` (~5 KB) untuk titik detik presisi mengikuti hasil cut A-Roll.
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => {
              setActiveMode('photo');
              setError(null);
            }}
            className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors ${
              activeMode === 'photo'
                ? 'bg-[#1A7A62]/25 border-[#5EEAD4] text-white'
                : 'bg-[#0F1B2E] border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <ImageIcon
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                activeMode === 'photo' ? 'text-[#5EEAD4]' : 'text-slate-400'
              }`}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold">3. Foto → Video Flow</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Upload 1 foto produk/BTS → AI rancang 3 prompt gerak Frames to Video.
              </div>
            </div>
          </button>
        </div>

        {activeMode === 'photo' ? (
          <PhotoToVideoPromptPanel
            theme="dark"
            brand={brand}
            language={language}
            defaultAspectRatio={aspectRatio}
            contextNote={title}
          />
        ) : (
          <>
        {/* Input Source & Config Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#0F1B2E] border border-white/10 space-y-4">
          {/* SRT Upload / Paste Area */}
          {inputMode === 'srt' && (
            <div className="space-y-2.5 p-3.5 rounded-xl bg-[#070C15] border border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={srtFileInputRef}
                    type="file"
                    accept=".srt,.vtt,.txt"
                    onChange={handleSrtFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => srtFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Pilih File .SRT / .TXT</span>
                  </button>
                  {srtFileName && (
                    <span className="text-[11px] font-mono text-[#5EEAD4]">
                      {srtFileName}
                    </span>
                  )}
                  {srtStats.cueCount > 0 && (
                    <span className="text-[11px] font-mono text-[#FBBF24]">
                      ✓ {srtStats.cueCount} blok subtitle · Durasi {srtStats.lastTimestamp}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowSrtGuide((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-[#5EEAD4]"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showSrtGuide ? 'Tutup Panduan CapCut' : 'Cara export .srt dari CapCut?'}</span>
                </button>
              </div>

              {showSrtGuide && (
                <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-300 space-y-1 leading-relaxed">
                  <div className="font-bold text-[#F59E3F]">
                    Langkah Cepat di CapCut Desktop (1 detik, tanpa render video):
                  </div>
                  <p>
                    1) Potong jeda napas A-Roll → 2) Klik <strong>Text → Auto Captions → Indonesian → Generate</strong> → 3) Klik <strong>Export</strong> → 4) <strong>Matikan centang Video &amp; Audio</strong>, aktifkan <strong>Captions (SRT)</strong> → Export lalu unggah file `.srt` di sini.
                  </p>
                </div>
              )}

              <textarea
                aria-label="Isi file SRT CapCut"
                value={srtText}
                disabled={isGenerating}
                onChange={(e) => setSrtText(e.target.value)}
                rows={4}
                placeholder={`Tempel isi file .srt di sini, contoh:\n1\n00:00:00,000 --> 00:00:03,400\nKenapa banyak konten bagus tapi berhenti di 3 detik pertama?`}
                className="w-full p-3 bg-[#0F1B2E] border border-white/10 focus:border-[#E87D1E] focus:outline-none rounded-lg text-xs font-mono text-slate-200 leading-relaxed resize-y"
              />
            </div>
          )}

          {/* Aspect Ratio + Visual Style Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-3 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                Rasio Video Flow
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: '9:16', label: '9:16', sub: 'Reels/TikTok' },
                    { id: '16:9', label: '16:9', sub: 'YouTube' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setAspectRatio(r.id)}
                    className={`p-2 rounded-lg border text-center transition-colors ${
                      aspectRatio === r.id
                        ? 'bg-[#E87D1E]/25 border-[#E87D1E] text-white'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-mono font-bold">{r.label}</div>
                    <div className="text-[10px] text-slate-400">{r.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-9 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                Gaya Sinematografi B-Roll
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {VISUAL_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setVisualStyle(st.id)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      visualStyle === st.id
                        ? 'bg-[#1A7A62]/25 border-[#1A7A62] text-white'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-bold">{st.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{st.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <CharacterAssetSelectorBar
            characters={brand?.characterAssets}
            selectedCharacterId={selectedCharacterId}
            onSelectCharacterId={setSelectedCharacterId}
            contextHint="broll"
            theme="dark"
          />

          {/* Extra Visual Direction + Generate Button */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              value={customDirection}
              disabled={isGenerating}
              onChange={(e) => setCustomDirection(e.target.value)}
              placeholder="Arahan visual opsional: misal banyak adegan meja kerja studio foto, suasana kedai kopi lokal, atau close-up produk..."
              className="flex-1 h-10 px-3.5 text-xs text-white placeholder:text-slate-500 bg-[#070C15] border border-white/15 focus:border-[#E87D1E] focus:outline-none rounded-lg"
            />
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerate}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-bold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyusun B-Roll &amp; Prompt Flow...</span>
                </>
              ) : output ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Susun Ulang B-Roll</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Susun B-Roll &amp; Prompt Google Flow</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#FCA5A5]" role="alert">
              {error}
            </p>
          )}
        </div>

        {/* Results Section */}
        {output && (
          <div className="space-y-4">
            {/* Summary + Export Bar */}
            <div className="p-4 rounded-xl bg-[#0F1B2E] border border-[#1A7A62]/40 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="font-bold text-[#5EEAD4]">
                    {output.slots.length} Klip B-Roll ({output.aspectRatio})
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-300">
                    {doneCount}/{output.slots.length} selesai dirender di Flow
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-[#FBBF24]">
                    {output.inputMode === 'srt' ? 'Timestamp SRT Akurat' : 'Estimasi Ritme Script'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {output.pacingSummary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('edit_sheet', formatEditSheetText(title, output))}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg whitespace-nowrap"
                >
                  {copiedKey === 'edit_sheet' ? (
                    <Check className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'edit_sheet' ? 'Edit Sheet Disalin' : 'Salin Edit Sheet'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadEditSheetCsv(title, output)}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh CSV Marker</span>
                </button>
              </div>
            </div>

            {/* Individual B-Roll Clip Cards */}
            <div className="space-y-3">
              {output.slots.map((slot) => {
                const isDone = Boolean(doneClips[slot.clipId]);
                const activeTab: CardPromptTab =
                  cardTabs[slot.clipId] ??
                  (slot.recommendedMode === 'image-to-video' ? 'i2v' : 't2v');
                const promptText = getActivePromptForSlot(slot);

                return (
                  <div
                    key={slot.clipId}
                    className={`rounded-xl border p-4 space-y-3 transition-colors ${
                      isDone
                        ? 'bg-[#1A7A62]/10 border-[#1A7A62]/45 opacity-80'
                        : 'bg-[#0F1B2E] border-white/10'
                    }`}
                  >
                    {/* Card Top Metadata */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setDoneClips((prev) => ({
                              ...prev,
                              [slot.clipId]: !prev[slot.clipId],
                            }))
                          }
                          aria-label={`Tandai ${slot.clipId} selesai`}
                          className="mt-0.5 text-slate-300 hover:text-[#5EEAD4] shrink-0"
                        >
                          {isDone ? (
                            <CheckSquare className="w-4 h-4 text-[#5EEAD4]" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                            <span className="px-2 py-0.5 rounded bg-[#E87D1E]/20 text-[#F59E3F] font-bold">
                              {slot.clipId}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-white/10 text-white font-bold tabular-nums">
                              {slot.startTime} – {slot.endTime} ({slot.durationSec} dtk)
                            </span>
                            <span className="text-[#5EEAD4]">{slot.cameraMotion}</span>
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed">
                            <span className="text-slate-400 font-semibold">Saat ucapan: </span>
                            “{slot.spokenAnchor}”
                          </p>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {slot.visualIntent}
                          </p>
                        </div>
                      </div>

                      {/* CapCut Overlay Meta */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px] shrink-0">
                        {slot.onScreenText && (
                          <span className="px-2.5 py-1 rounded-lg bg-[#FBBF24]/15 border border-[#FBBF24]/30 text-[#FBBF24] font-semibold">
                            Teks: {slot.onScreenText}
                          </span>
                        )}
                        {slot.sfxSuggestion && (
                          <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300 font-mono">
                            SFX: {slot.sfxSuggestion}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Google Flow Prompt Switcher */}
                    <div className="rounded-xl bg-[#070C15] border border-white/10 p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex flex-wrap p-0.5 bg-white/5 border border-white/10 rounded-lg text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              setCardTabs((prev) => ({ ...prev, [slot.clipId]: 't2v' }))
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-semibold transition-colors ${
                              activeTab === 't2v'
                                ? 'bg-[#E87D1E] text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <Film className="w-3 h-3" />
                            <span>
                              Text-to-Video{slot.recommendedMode === 'text-to-video' ? ' ★' : ''}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setCardTabs((prev) => ({ ...prev, [slot.clipId]: 'i2v' }))
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-semibold transition-colors ${
                              activeTab === 'i2v'
                                ? 'bg-[#1A7A62] text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <ImageIcon className="w-3 h-3" />
                            <span>
                              Foto → Video{slot.recommendedMode === 'image-to-video' ? ' ★' : ''}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setCardTabs((prev) => ({ ...prev, [slot.clipId]: 'id' }))
                            }
                            className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                              activeTab === 'id'
                                ? 'bg-white/20 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Ringkasan ID
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy(`${slot.clipId}_${activeTab}`, promptText)}
                          className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-bold text-white bg-white/10 hover:bg-white/20 rounded-md whitespace-nowrap"
                        >
                          {copiedKey === `${slot.clipId}_${activeTab}` ? (
                            <>
                              <Check className="w-3 h-3 text-[#5EEAD4]" />
                              <span>Disalin!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Salin Prompt Flow</span>
                            </>
                          )}
                        </button>
                      </div>

                      {activeTab === 'i2v' && (
                        <div className="text-[11px] text-[#5EEAD4] bg-[#1A7A62]/15 border border-[#1A7A62]/35 rounded-md px-2.5 py-1.5">
                          Tip Google Flow: Pilih mode <strong>Frames to Video</strong>, unggah foto produk/studio aslimu sebagai frame pertama, lalu tempel prompt gerak kamera di bawah.
                        </div>
                      )}

                      <p className="text-xs text-slate-200 font-mono leading-relaxed select-all">
                        {promptText}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
