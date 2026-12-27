import {
  Check,
  Copy,
  ExternalLink,
  Film,
  Layers,
  Loader2,
  MonitorPlay,
  PlusCircle,
  RefreshCw,
  Scissors,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { requestArticleToReels } from '../lib/apiClient';
import { buildBusinessMachineMicroToolDeepLink } from '../lib/businessMachineBridge';
import { buildQueueItemFromArticleReelsEpisode } from '../lib/exporters';
import type {
  ArticleToReelsDuration,
  ArticleToReelsEpisode,
  ArticleToReelsMode,
  ArticleToReelsOutput,
  BrandBrain,
  ContentQueueItem,
  OutputLanguage,
} from '../shared/marketingTypes';

interface ArticleToReelsPanelProps {
  activeBrand: BrandBrain;
  queueItems?: ContentQueueItem[];
  articleTitle: string;
  articleMarkdown: string;
  seedKeyword: string;
  language: OutputLanguage;
  convertedResult: ArticleToReelsOutput | null;
  onConvertedResultChange: (next: ArticleToReelsOutput | null) => void;
  onOpenEpisodeTeleprompter: (episodeIndex: number) => void;
  onOpenEpisodeBRoll?: (episodeIndex: number) => void;
  onAddQueueItems: (items: ContentQueueItem[]) => void;
  onNotify: (message: string) => void;
  onClose?: () => void;
}

const DURATION_OPTIONS: Array<{
  value: ArticleToReelsDuration;
  label: string;
  hint: string;
}> = [
  { value: 45, label: '45 Detik', hint: '~95–115 kata · Tajam' },
  { value: 60, label: '60 Detik', hint: '~130–155 kata · Ideal' },
  { value: 90, label: '90 Detik', hint: '~190–225 kata · Mendalam' },
];

const MODE_OPTIONS: Array<{
  value: ArticleToReelsMode;
  label: string;
  hint: string;
}> = [
  {
    value: 'single-core',
    label: '1 Video Padat',
    hint: 'Sari pati terkuat dari seluruh artikel',
  },
  {
    value: 'series-3-part',
    label: 'Seri 3 Part',
    hint: 'Pecah 3 episode agar kedalaman utuh',
  },
];

function countSpokenWords(script: string): number {
  const withoutCues = script
    .replace(/\[(?:B-?ROLL|VISUAL|TEKS\s*LAYAR|ON-?SCREEN(?:\s*TEXT)?|AUDIO|SFX|KAMERA|CAMERA|SHOT|CUT(?:\s*TO)?|TRANSISI|HOOK|BODY|CTA)[^\]]*\]/gi, ' ')
    .replace(/^\s*(?:HOOK|BODY|CTA)\s*:\s*/gim, ' ')
    .replace(/[#*_>`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!withoutCues) return 0;
  return withoutCues.split(/\s+/).filter(Boolean).length;
}

function replaceHookInScript(script: string, nextHook: string): string {
  const cleanHook = nextHook.trim();
  if (!cleanHook) return script;
  const lines = script.replace(/\r\n/g, '\n').split('\n');

  // Case 1: Inline "[HOOK] ..." or "HOOK: ..."
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (/^\[HOOK\]\s+.+$/i.test(trimmed)) {
      lines[i] = `[HOOK] ${cleanHook}`;
      return lines.join('\n');
    }
    if (/^HOOK\s*:\s+.+$/i.test(trimmed)) {
      lines[i] = `HOOK: ${cleanHook}`;
      return lines.join('\n');
    }
    // Case 2: Standalone "[HOOK]" or "HOOK:" line followed by spoken line
    if (/^(\[HOOK\]|HOOK\s*:)$/i.test(trimmed)) {
      for (let j = i + 1; j < lines.length; j += 1) {
        const candidate = lines[j].trim();
        if (!candidate) continue;
        if (/^\[(?:B-?ROLL|VISUAL|TEKS\s*LAYAR|BODY|CTA)/i.test(candidate)) break;
        lines[j] = cleanHook;
        return lines.join('\n');
      }
      lines.splice(i + 1, 0, cleanHook);
      return lines.join('\n');
    }
  }

  return `[HOOK]\n${cleanHook}\n\n${script}`;
}

export function ArticleToReelsPanel({
  activeBrand,
  queueItems = [],
  articleTitle,
  articleMarkdown,
  seedKeyword,
  language,
  convertedResult,
  onConvertedResultChange,
  onOpenEpisodeTeleprompter,
  onOpenEpisodeBRoll,
  onAddQueueItems,
  onNotify,
  onClose,
}: ArticleToReelsPanelProps) {
  const [durationSec, setDurationSec] = useState<ArticleToReelsDuration>(
    convertedResult?.durationSec ?? 60
  );
  const [mode, setMode] = useState<ArticleToReelsMode>(
    convertedResult?.mode ?? 'single-core'
  );
  const [customFocus, setCustomFocus] = useState('');
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeEpisodeIdx, setActiveEpisodeIdx] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedEpisodeIds, setSavedEpisodeIds] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!convertedResult) {
      setActiveEpisodeIdx(0);
      return;
    }
    setDurationSec(convertedResult.durationSec);
    setMode(convertedResult.mode);
    if (activeEpisodeIdx >= convertedResult.episodes.length) {
      setActiveEpisodeIdx(0);
    }
  }, [convertedResult, activeEpisodeIdx]);

  const activeEpisode: ArticleToReelsEpisode | null = useMemo(() => {
    if (!convertedResult || convertedResult.episodes.length === 0) return null;
    return convertedResult.episodes[activeEpisodeIdx] ?? convertedResult.episodes[0];
  }, [convertedResult, activeEpisodeIdx]);

  const spokenStats = useMemo(() => {
    if (!activeEpisode) return { words: 0, seconds: 0 };
    const words = countSpokenWords(activeEpisode.fullScriptMarkdown);
    const seconds = Math.max(15, Math.round((words / 130) * 60));
    return { words, seconds };
  }, [activeEpisode]);

  async function handleConvert() {
    if (isConverting || !articleMarkdown.trim()) return;
    setIsConverting(true);
    setError(null);
    try {
      const res = await requestArticleToReels({
        brand: activeBrand,
        articleTitle,
        articleMarkdown,
        seedKeyword,
        durationSec,
        mode,
        customFocus: customFocus.trim() || undefined,
        language,
      });
      onConvertedResultChange(res.data);
      setActiveEpisodeIdx(0);
      setSavedEpisodeIds({});
      onNotify(
        res.data.mode === 'series-3-part'
          ? `Artikel berhasil dikonversi menjadi Seri ${res.data.episodes.length} Part Reels/TikTok (~${durationSec} dtk/part).`
          : `Artikel berhasil dipadatkan ke Script Reels/TikTok (~${durationSec} dtk) yang siap Teleprompter.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mengonversi Artikel Blog SEO ke Script Reels / TikTok.'
      );
    } finally {
      setIsConverting(false);
    }
  }

  function handleSwapHook(hookText: string) {
    if (!convertedResult || !activeEpisode) return;
    const updatedScript = replaceHookInScript(activeEpisode.fullScriptMarkdown, hookText);
    const nextEpisodes = convertedResult.episodes.map((ep, idx) =>
      idx === activeEpisodeIdx ? { ...ep, fullScriptMarkdown: updatedScript } : ep
    );
    onConvertedResultChange({
      ...convertedResult,
      episodes: nextEpisodes,
    });
    onNotify('Hook pembuka di script berhasil diperbarui.');
  }

  function handleCopyText(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1600);
  }

  function findExistingEpisodeQueueItem(
    episode: ArticleToReelsEpisode,
    episodeIndex: number
  ): ContentQueueItem | null {
    const savedId = savedEpisodeIds[episodeIndex];
    if (savedId) {
      const byId = queueItems.find((q) => q.id === savedId);
      if (byId) return byId;
    }
    const cleanTitle = episode.title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
    if (cleanTitle.length < 6) return null;
    return (
      queueItems.find((q) => {
        const ch = q.channel.toLowerCase();
        const isReels = ch.includes('reel') || ch.includes('tiktok') || ch.includes('short');
        return (
          isReels &&
          q.brandName.toLowerCase() === activeBrand.brandName.toLowerCase() &&
          q.title
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, ' ')
            .trim() === cleanTitle
        );
      }) ?? null
    );
  }

  const activeEpisodeExistingQueue = activeEpisode
    ? findExistingEpisodeQueueItem(activeEpisode, activeEpisodeIdx)
    : null;

  function handleSaveEpisodeToQueue(episode: ArticleToReelsEpisode, staggerIndex = 0) {
    if (!convertedResult) return;
    const existing = findExistingEpisodeQueueItem(episode, staggerIndex);
    const built = buildQueueItemFromArticleReelsEpisode(episode, {
      brandName: activeBrand.brandName,
      sourceTitle: articleTitle,
      mode: convertedResult.mode,
      staggerIndex,
    });
    const itemToSave = existing ? { ...built, id: existing.id } : built;
    onAddQueueItems([itemToSave]);
    setSavedEpisodeIds((prev) => ({ ...prev, [staggerIndex]: itemToSave.id }));
    if (!existing) {
      onNotify(`"${episode.title}" ditambahkan ke Content Queue (Reels & TikTok).`);
    }
  }

  function handleSaveAllSeriesToQueue() {
    if (!convertedResult || convertedResult.episodes.length === 0) return;
    const nextIds: Record<number, string> = { ...savedEpisodeIds };
    let newCount = 0;
    const items = convertedResult.episodes.map((ep, idx) => {
      const existing = findExistingEpisodeQueueItem(ep, idx);
      const built = buildQueueItemFromArticleReelsEpisode(ep, {
        brandName: activeBrand.brandName,
        sourceTitle: articleTitle,
        mode: convertedResult.mode,
        staggerIndex: idx,
      });
      const itemToSave = existing ? { ...built, id: existing.id } : built;
      nextIds[idx] = itemToSave.id;
      if (!existing) newCount += 1;
      return itemToSave;
    });
    onAddQueueItems(items);
    setSavedEpisodeIds(nextIds);
    if (newCount > 0) {
      onNotify(
        newCount === items.length
          ? `Semua ${items.length} Part Script Reels/TikTok berhasil ditambahkan ke Content Queue.`
          : `${newCount} Part baru ditambahkan & ${items.length - newCount} Part lama diperbarui di Content Queue.`
      );
    }
  }

  return (
    <section className="rounded-2xl border border-[#E87D1E]/40 bg-[#FAF6F0]/75 overflow-hidden">
      {/* Top Studio Header */}
      <div className="bg-[#162A47] px-5 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Scissors className="w-4 h-4 text-[#F59E3F] shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white leading-snug">
              Konversi Artikel Blog SEO → Script Reels / TikTok
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Pertahankan kedalaman argumen, data, &amp; gaya menjelaskan artikel ini dalam format lisan siap Teleprompter.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel konversi Reels"
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Controls Area */}
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Duration Selector */}
          <div>
            <div className="text-xs font-bold text-[#162A47] mb-2">
              1. Target Durasi Video (Ritme Bicara ~130 kata/menit)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DURATION_OPTIONS.map((opt) => {
                const active = durationSec === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isConverting}
                    onClick={() => setDurationSec(opt.value)}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-[#162A47] text-white border-[#162A47]'
                        : 'bg-white text-[#162A47] border-[#DDD4C7] hover:border-[#162A47]/40'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 leading-tight ${
                        active ? 'text-slate-300' : 'text-[#64748B]'
                      }`}
                    >
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Format Mode Selector */}
          <div>
            <div className="text-xs font-bold text-[#162A47] mb-2">
              2. Strategi Pemadatan Materi
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MODE_OPTIONS.map((opt) => {
                const active = mode === opt.value;
                const Icon = opt.value === 'series-3-part' ? Layers : Film;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isConverting}
                    onClick={() => setMode(opt.value)}
                    className={`flex items-start gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                        : 'bg-white text-[#162A47] border-[#DDD4C7] hover:border-[#1A7A62]/45'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                        active ? 'text-[#FDE68A]' : 'text-[#1A7A62]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug">{opt.label}</div>
                      <div
                        className={`text-[10px] mt-0.5 leading-tight ${
                          active ? 'text-emerald-100' : 'text-[#64748B]'
                        }`}
                      >
                        {opt.hint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Optional Custom Focus + Generate Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            value={customFocus}
            disabled={isConverting}
            onChange={(e) => setCustomFocus(e.target.value)}
            placeholder="Fokus opsional: misal soroti analogi utama, data perbandingan, atau studi kasus tertentu..."
            className="flex-1 h-10 px-3.5 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
          />
          <button
            type="button"
            disabled={isConverting}
            onClick={handleConvert}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-bold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
          >
            {isConverting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>
                  {mode === 'series-3-part'
                    ? 'Memecah ke Seri 3 Part...'
                    : 'Memadatkan ke Script Reels...'}
                </span>
              </>
            ) : convertedResult ? (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Konversi Ulang ({durationSec} dtk)</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  Konversi ke {mode === 'series-3-part' ? 'Seri 3 Part' : `Reels ${durationSec} dtk`}
                </span>
              </>
            )}
          </button>
        </div>

        {error && (
          <p className="text-xs font-medium text-[#DF5B42]" role="alert">
            {error}
          </p>
        )}

        {/* Converted Episodes Output */}
        {convertedResult && activeEpisode && (
          <div className="pt-4 border-t border-[#E6DFD5] space-y-4">
            {convertedResult.adaptationStrategy && (
              <div className="px-3.5 py-2.5 bg-white border border-[#1A7A62]/30 rounded-xl text-xs text-[#334155] leading-relaxed">
                <strong className="text-[#1A7A62]">Strategi Adaptasi: </strong>
                {convertedResult.adaptationStrategy}
              </div>
            )}

            {/* Series Part Tabs */}
            {convertedResult.episodes.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="inline-flex flex-wrap gap-1.5 p-1 bg-white border border-[#DDD4C7] rounded-xl">
                  {convertedResult.episodes.map((ep, idx) => {
                    const active = idx === activeEpisodeIdx;
                    return (
                      <button
                        key={ep.partNumber}
                        type="button"
                        onClick={() => setActiveEpisodeIdx(idx)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#162A47] text-white'
                            : 'text-[#475569] hover:text-[#162A47] hover:bg-[#FAF6F0]'
                        }`}
                      >
                        Part {ep.partNumber}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleSaveAllSeriesToQueue}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Simpan Semua {convertedResult.episodes.length} Part ke Queue</span>
                </button>
              </div>
            )}

            {/* Active Episode Card */}
            <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3.5 border-b border-[#E6DFD5]">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="font-bold text-[#E87D1E] uppercase">
                      {activeEpisode.partLabel}
                    </span>
                    <span className="text-[#94A3B8]">·</span>
                    <span className="text-[#1A7A62] font-semibold">
                      ~{spokenStats.seconds} dtk ({spokenStats.words} kata bicara)
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-[#162A47] leading-snug">
                    {activeEpisode.title}
                  </h4>
                  {activeEpisode.angleSummary && (
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {activeEpisode.angleSummary}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenEpisodeTeleprompter(activeEpisodeIdx)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap"
                  >
                    <MonitorPlay className="w-3.5 h-3.5 text-[#F59E3F]" />
                    <span>Buka Teleprompter</span>
                  </button>
                  {onOpenEpisodeBRoll && (
                    <button
                      type="button"
                      onClick={() => onOpenEpisodeBRoll(activeEpisodeIdx)}
                      className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>B-Roll Flow</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        `script_${activeEpisodeIdx}`,
                        activeEpisode.fullScriptMarkdown
                      )
                    }
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg whitespace-nowrap"
                  >
                    {copiedKey === `script_${activeEpisodeIdx}` ? (
                      <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === `script_${activeEpisodeIdx}` ? 'Disalin' : 'Salin Script'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveEpisodeToQueue(activeEpisode, activeEpisodeIdx)}
                    className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white rounded-lg whitespace-nowrap ${
                      activeEpisodeExistingQueue
                        ? 'bg-[#0F766E] hover:bg-[#115E59]'
                        : 'bg-[#1A7A62] hover:bg-[#14634F]'
                    }`}
                  >
                    {activeEpisodeExistingQueue ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <PlusCircle className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {activeEpisodeExistingQueue ? 'Simpan Pembaruan' : 'Simpan ke Queue'}
                    </span>
                  </button>
                  <a
                    href={
                      buildBusinessMachineMicroToolDeepLink(activeBrand, {
                        channel: 'Instagram Reels',
                        title: activeEpisode.title,
                        hook: activeEpisode.hookOptions?.[0] || activeEpisode.title,
                        body: activeEpisode.fullScriptMarkdown || activeEpisode.caption,
                        cta:
                          activeEpisode.fullScriptMarkdown.match(/\[CTA\]\s*([^\n]+)/i)?.[1]?.trim() ||
                          '',
                      }).url
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Jadikan script Reels ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)"
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#4338CA] bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE] rounded-lg whitespace-nowrap transition-colors"
                  >
                    <Wrench className="w-3.5 h-3.5 text-[#4F46E5]" />
                    <span>Jadikan Micro-Tool</span>
                    <ExternalLink className="w-3 h-3 text-[#6366F1]" />
                  </a>
                </div>
              </div>

              {/* 1-Click Hook Swapper */}
              {activeEpisode.hookOptions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[#162A47] uppercase tracking-wide">
                    Opsi Hook 0–3 Detik (Klik untuk langsung pakai di script &amp; Teleprompter)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {activeEpisode.hookOptions.map((hook, hIdx) => {
                      const isCurrent = activeEpisode.fullScriptMarkdown
                        .toLowerCase()
                        .includes(hook.trim().toLowerCase().slice(0, 32));
                      return (
                        <button
                          key={hIdx}
                          type="button"
                          onClick={() => handleSwapHook(hook)}
                          className={`p-2.5 rounded-lg border text-left text-xs leading-snug transition-colors ${
                            isCurrent
                              ? 'bg-[#FFFBEB] border-[#E87D1E] text-[#162A47] font-semibold'
                              : 'bg-[#FAF6F0]/60 border-[#E6DFD5] text-[#475569] hover:border-[#E87D1E]/60 hover:text-[#162A47]'
                          }`}
                        >
                          <span className="block text-[10px] font-mono uppercase text-[#E87D1E] mb-0.5">
                            Opsi {hIdx + 1} {isCurrent ? '· Aktif' : '· Pakai'}
                          </span>
                          “{hook}”
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Teleprompter-Ready Script Preview */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#162A47] uppercase tracking-wide">
                    Script Bicara (Otomatis Terwarna di Teleprompter)
                  </span>
                  <span className="font-mono text-[#64748B]">
                    [HOOK] Emas · [BODY] Putih · [CTA] Hijau
                  </span>
                </div>
                <div className="p-4 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-xl max-h-[380px] overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-sans text-sm text-[#162A47] leading-relaxed">
                    {activeEpisode.fullScriptMarkdown}
                  </pre>
                </div>
              </div>

              {/* Caption & Hashtags */}
              {(activeEpisode.caption || activeEpisode.hashtags.length > 0) && (
                <div className="p-3.5 bg-[#FAF6F0]/50 border border-[#E6DFD5] rounded-xl space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#162A47] uppercase tracking-wide">
                      Caption &amp; Hashtags Reels / TikTok
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          `caption_${activeEpisodeIdx}`,
                          [activeEpisode.caption, activeEpisode.hashtags.join(' ')]
                            .filter(Boolean)
                            .join('\n\n')
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A7A62] hover:underline"
                    >
                      {copiedKey === `caption_${activeEpisodeIdx}` ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Caption Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Salin Caption</span>
                        </>
                      )}
                    </button>
                  </div>
                  {activeEpisode.caption && (
                    <p className="text-xs text-[#334155] leading-relaxed whitespace-pre-wrap">
                      {activeEpisode.caption}
                    </p>
                  )}
                  {activeEpisode.hashtags.length > 0 && (
                    <p className="text-[11px] font-mono text-[#1A7A62]">
                      {activeEpisode.hashtags.join(' ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
