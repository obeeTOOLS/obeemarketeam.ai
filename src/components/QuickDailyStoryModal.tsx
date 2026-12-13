import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  HelpCircle,
  Layers,
  Link2,
  Loader2,
  MessageCircleQuestion,
  Pencil,
  RefreshCw,
  Smartphone,
  Sparkles,
  Swords,
  Wand2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { requestQuickDailyStory } from '../lib/apiClient';
import {
  getBrandVisualIdentity,
  isCommunityBrand,
  isPersonalBrand,
  type BrandBrain,
  type CarouselPhotoLayout,
  type ContentQueueItem,
  type QuickDailyStoryOutput,
  type QuickStoryFrameDraft,
  type QuickStoryTheme,
  type QueueVisualDraft,
} from '../shared/marketingTypes';

interface QuickDailyStoryModalProps {
  brands: BrandBrain[];
  defaultBrand: BrandBrain;
  recentQueueTitlesByBrand?: Record<string, string[]>;
  onAddItem: (item: ContentQueueItem, openVisualStudio?: boolean) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

const STORY_THEME_OPTIONS: Array<{
  id: QuickStoryTheme;
  label: string;
  subtitle: string;
  badge: string;
  icon: typeof Sparkles;
}> = [
  {
    id: 'auto-surprise',
    label: 'Kejutan Harian AI',
    subtitle: 'AI pilihkan sudut paling segar & interaktif hari ini',
    badge: '1-Klik Otomatis',
    icon: Sparkles,
  },
  {
    id: 'poll-debate',
    label: 'Polling & Duel A vs B',
    subtitle: 'Pancing tap cepat lewat perbandingan 2 pilihan',
    badge: 'Poll / Versus',
    icon: Swords,
  },
  {
    id: 'quiz-myth',
    label: 'Kuis Mitos vs Fakta',
    subtitle: 'Tebak-tebakan ringan yang bikin audiens klik jawaban',
    badge: 'Quiz / Edukasi',
    icon: HelpCircle,
  },
  {
    id: 'bts-diary',
    label: 'Diary & BTS Lapangan',
    subtitle: 'Cerita spontan di balik layar yang hangat & natural',
    badge: 'Diary 9:16',
    icon: Camera,
  },
  {
    id: 'qa-curhat',
    label: 'Tanya Jawab (Q&A)',
    subtitle: 'Buka ruang ngobrol lewat stiker Question Box',
    badge: 'Q&A Komunitas',
    icon: MessageCircleQuestion,
  },
  {
    id: 'soft-cta',
    label: 'Cerita → Soft Link / DM',
    subtitle: 'Bangun rasa penasaran dulu lalu arahkan ke link/DM',
    badge: 'Soft CTA',
    icon: Link2,
  },
];

const STORY_LAYOUT_BADGE_MAP: Partial<Record<CarouselPhotoLayout, string>> = {
  'story-fact-quote': 'Fakta / Kutipan',
  'story-poll-quiz': 'Poll / Quiz',
  'story-versus': 'Duel 2 Foto (A vs B)',
  'story-qa': 'Tanya Jawab (Q&A)',
  'story-teaser-link': 'Teaser + Link',
  'story-diary': 'Diary Lapangan',
};

function getQuickTopicChips(brand: BrandBrain): string[] {
  const niche = (brand.industryNiche || '').toLowerCase();
  if (
    isCommunityBrand(brand) ||
    niche.includes('wisata') ||
    niche.includes('travel') ||
    niche.includes('budaya') ||
    niche.includes('media')
  ) {
    return [
      'Spot tersembunyi yang jarang diketahui orang',
      'Mitos vs fakta soal rute / tradisi lokal',
      'Polling: pilih destinasi akhir pekan favoritmu',
    ];
  }
  if (isPersonalBrand(brand)) {
    return [
      'Pelajaran paling penting yang baru aku alami minggu ini',
      'Mitos yang sering bikin pemula salah langkah',
      'Behind-the-scenes proses kerja hari ini',
    ];
  }
  return [
    'Fakta menarik di balik proses / layanan kami',
    'Polling: fitur atau varian mana yang paling kamu suka?',
    'Pertanyaan yang paling sering ditanyakan lewat DM',
  ];
}

function buildTodayStorySchedule(): { scheduledFor: string; scheduledTime: string } {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const ymd = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const hour = now.getHours();
  const timeStr = hour < 10 ? '10:00' : hour < 15 ? '16:30' : '19:30';
  return {
    scheduledFor: `${ymd}T${timeStr}`,
    scheduledTime: timeStr,
  };
}

function buildQueueItemFromQuickStory(
  brand: BrandBrain,
  storyTitle: string,
  result: QuickDailyStoryOutput,
  frames: QuickStoryFrameDraft[]
): ContentQueueItem {
  const nowIso = new Date().toISOString();
  const { scheduledFor, scheduledTime } = buildTodayStorySchedule();
  const brandVisual = getBrandVisualIdentity(brand);

  const roleLabels = ['HOOK', 'INTERAKSI', 'CERITA / BUKTI', 'CTA · LINK / DM'];
  const frameBlocks = frames.map((f, idx) => {
    const label = roleLabels[idx] ?? `FRAME ${idx + 1}`;
    const versusLine =
      f.recommendedLayout === 'story-versus'
        ? `\nLabel Duel: ${f.versusLabelA || 'OPSI A'} vs ${f.versusLabelB || 'OPSI B'}`
        : '';
    return [
      `FRAME ${idx + 1} (${label}) — ${f.kicker}`,
      `${f.headline}`,
      f.body ? `${f.body}` : '',
      `[STIKER IG: ${f.stickerHint}]${versusLine}`,
      `Saran Foto: ${f.photoCue}`,
    ]
      .filter(Boolean)
      .join('\n');
  });

  const checklistBlock =
    result.uploadChecklist.length > 0
      ? `\n\nCHECKLIST UPLOAD MANUAL IG STORY:\n${result.uploadChecklist
          .map((step, i) => `${i + 1}. ${step}`)
          .join('\n')}`
      : '';

  const body = `${frameBlocks.join('\n\n')}${checklistBlock}`;

  const visualDraft: QueueVisualDraft = {
    mode: 'carousel',
    theme: 'brand-guideline',
    layoutStyle: brandVisual.layoutStyle,
    fontStyle: brandVisual.fontStyle,
    carousel: {
      aspectRatio: '9:16',
      slides: frames.map((f, idx) => ({
        id: `story-frame-${idx + 1}`,
        role: f.role,
        kicker: f.kicker,
        headline: f.headline,
        body: f.body,
        photoLayout: f.recommendedLayout,
        storyStickerHint: f.stickerHint,
        ...(f.recommendedLayout === 'story-versus'
          ? {
              beforeLabel: f.versusLabelA || 'OPSI A',
              afterLabel: f.versusLabelB || 'OPSI B',
            }
          : {}),
      })),
    },
    savedAt: nowIso,
  };

  return {
    id: `qstory_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    brandName: brand.brandName,
    title: storyTitle.trim() || result.storyTitle || `IG Story Harian — ${brand.brandName}`,
    agentSource: 'copywriter',
    channel: 'Instagram Story',
    contentType: 'Instagram Story (9:16)',
    body,
    metadataSummary: `Story Harian AI · ${result.themeLabel} · ${result.bestPostWindow}`.slice(0, 240),
    status: 'Draft',
    scheduledFor,
    scheduledTime,
    mediaType: 'carousel',
    visualDraft,
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

export function QuickDailyStoryModal({
  brands,
  defaultBrand,
  recentQueueTitlesByBrand,
  onAddItem,
  onNotify,
  onClose,
}: QuickDailyStoryModalProps) {
  const [selectedBrandId, setSelectedBrandId] = useState<string>(defaultBrand.id);
  const [storyTheme, setStoryTheme] = useState<QuickStoryTheme>('auto-surprise');
  const [topicHint, setTopicHint] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<QuickDailyStoryOutput | null>(null);
  const [editableTitle, setEditableTitle] = useState('');
  const [editableFrames, setEditableFrames] = useState<QuickStoryFrameDraft[]>([]);
  const [editingFrameIdx, setEditingFrameIdx] = useState<number | null>(null);
  const [variationCount, setVariationCount] = useState(0);

  const selectedBrand = useMemo(
    () => brands.find((b) => b.id === selectedBrandId) ?? defaultBrand,
    [brands, selectedBrandId, defaultBrand]
  );

  const topicChips = useMemo(() => getQuickTopicChips(selectedBrand), [selectedBrand]);

  async function handleGenerate(isRegenerate = false) {
    setIsLoading(true);
    setErrorMsg(null);
    setEditingFrameIdx(null);
    const nextVariation = isRegenerate ? variationCount + 1 : 0;
    setVariationCount(nextVariation);

    try {
      const recentTitles = recentQueueTitlesByBrand?.[selectedBrand.brandName] ?? [];
      const res = await requestQuickDailyStory({
        brand: selectedBrand,
        storyTheme,
        topicHint: topicHint.trim() || undefined,
        recentQueueTitles: recentTitles.slice(0, 12),
        variationSeed: isRegenerate ? `fresh-${Date.now()}-${nextVariation}` : undefined,
        language: 'id',
      });
      setResult(res.data);
      setEditableTitle(res.data.storyTitle);
      setEditableFrames(res.data.frames);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal membuat ide IG Story harian. Silakan coba lagi.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  function updateFrameField(
    index: number,
    field: keyof QuickStoryFrameDraft,
    value: string
  ) {
    setEditableFrames((prev) =>
      prev.map((frame, i) => (i === index ? { ...frame, [field]: value } : frame))
    );
  }

  function handleSave(openVisualStudio: boolean) {
    if (!result || editableFrames.length === 0) return;
    const queueItem = buildQueueItemFromQuickStory(
      selectedBrand,
      editableTitle,
      result,
      editableFrames
    );
    onAddItem(queueItem, openVisualStudio);
    onNotify(
      openVisualStudio
        ? 'Paket IG Story 4 Frame tersimpan — membuka Visual Studio 9:16...'
        : 'Paket IG Story Harian (4 Frame) berhasil masuk ke Antrean Konten.'
    );
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-[2px] p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-story-modal-title"
    >
      <div className="bg-white border border-[#E6DFD5] rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="bg-[#162A47] px-4 py-3.5 sm:px-6 sm:py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#6D28D9] border border-[#C4B5FD]/40 flex items-center justify-center shrink-0 mt-0.5">
              <Smartphone className="w-4.5 h-4.5 text-[#EDE9FE]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="quick-story-modal-title"
                  className="text-base sm:text-lg font-bold text-white leading-tight"
                >
                  Generator Ide IG Story Harian Cepat
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-[#6D28D9]/40 border border-[#C4B5FD]/40 text-[#EDE9FE]">
                  4 Frame · 9:16 · 1 Kredit
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                Langsung buat 1 paket IG Story interaktif siap pasang foto &amp; stiker native IG — tanpa perlu lewat Campaign penuh.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal Story Harian"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#FAF6F0]/60">
          {/* Controls Panel */}
          <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#475569] mb-1">
                  Brand Aktif
                </label>
                <select
                  value={selectedBrand.id}
                  onChange={(e) => {
                    setSelectedBrandId(e.target.value);
                    setResult(null);
                  }}
                  disabled={isLoading}
                  className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#6D28D9]"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.brandName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-8">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#475569] mb-1">
                  Topik / Momen Hari Ini <span className="font-normal normal-case text-slate-400">(Opsional — kosongkan untuk 1-klik otomatis)</span>
                </label>
                <input
                  type="text"
                  value={topicHint}
                  onChange={(e) => setTopicHint(e.target.value)}
                  disabled={isLoading}
                  placeholder="Contoh: air terjun tersembunyi di Sumut, proses packing pagi, atau promo akhir pekan..."
                  className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#6D28D9]"
                />
              </div>
            </div>

            {/* Quick Idea Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">Ide cepat:</span>
              {topicChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isLoading}
                  onClick={() => setTopicHint(chip)}
                  className="px-2.5 py-1 text-[11px] font-medium text-[#162A47] bg-[#FAF6F0] hover:bg-[#EDE9FE] hover:text-[#5B21B6] border border-[#E6DFD5] hover:border-[#C4B5FD] rounded-md transition-colors"
                >
                  + {chip}
                </button>
              ))}
            </div>

            {/* Theme Selector Grid */}
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#475569] mb-2">
                Pilih Pola Story Harian
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {STORY_THEME_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = storyTheme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isLoading}
                      onClick={() => setStoryTheme(opt.id)}
                      className={`text-left p-2.5 rounded-xl border transition-all ${
                        active
                          ? 'bg-[#F5F3FF] border-[#6D28D9] ring-1 ring-[#6D28D9]/30 shadow-xs'
                          : 'bg-white border-[#E6DFD5] hover:border-[#C4B5FD] hover:bg-[#FAF6F0]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                            active ? 'text-[#5B21B6]' : 'text-[#162A47]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{opt.label}</span>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                        {opt.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Generate Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#F0EAE0]">
              <p className="text-[11px] text-slate-500">
                AI otomatis membaca <strong>Brand Brain {selectedBrand.brandName}</strong> dan menghindari topik yang sudah ada di antrean.
              </p>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void handleGenerate(false)}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-bold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-xl shadow-sm disabled:opacity-60 whitespace-nowrap transition-colors"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Meracik 4 Frame Story...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>{result ? 'Generate Ulang' : 'Buat Paket IG Story (4 Frame)'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <div className="flex-1">
                <p className="font-semibold">Gagal menghasilkan ide IG Story</p>
                <p className="mt-0.5 text-red-700">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Result Preview */}
          {result && editableFrames.length > 0 && (
            <div className="space-y-4">
              {/* Summary Header */}
              <div className="bg-white border border-[#D8CFC2] rounded-xl p-4 space-y-2.5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[#F5F3FF] text-[#5B21B6] border border-[#DDD6FE]">
                      <Layers className="w-3 h-3" />
                      {result.themeLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                      <Clock className="w-3 h-3" />
                      {result.bestPostWindow}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => void handleGenerate(true)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-[11px] font-semibold text-[#5B21B6] bg-[#F5F3FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                    <span>Ide Baru Lainnya</span>
                  </button>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Judul Paket di Antrean Konten
                  </label>
                  <input
                    type="text"
                    value={editableTitle}
                    onChange={(e) => setEditableTitle(e.target.value)}
                    className="w-full h-9 px-3 text-sm font-bold text-[#162A47] bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-lg focus:outline-none focus:border-[#6D28D9]"
                  />
                </div>
                {result.themeSummary && (
                  <p className="text-xs text-slate-600 leading-relaxed">{result.themeSummary}</p>
                )}
              </div>

              {/* 4 Frame Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {editableFrames.map((frame, idx) => {
                  const isEditing = editingFrameIdx === idx;
                  const layoutLabel =
                    STORY_LAYOUT_BADGE_MAP[frame.recommendedLayout] ?? frame.recommendedLayout;
                  return (
                    <div
                      key={`qstory-frame-${frame.frameNumber}-${idx}`}
                      className="bg-white border border-[#E6DFD5] rounded-xl p-3.5 flex flex-col justify-between gap-2.5 shadow-xs"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="px-2 py-0.5 text-[10px] font-extrabold rounded bg-[#162A47] text-white shrink-0">
                              FRAME 0{idx + 1}
                            </span>
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#F5F3FF] text-[#5B21B6] border border-[#DDD6FE] truncate">
                              {layoutLabel}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditingFrameIdx(isEditing ? null : idx)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#162A47] shrink-0"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{isEditing ? 'Selesai' : 'Edit'}</span>
                          </button>
                        </div>

                        {isEditing ? (
                          <div className="space-y-2 pt-1">
                            <input
                              type="text"
                              value={frame.kicker}
                              onChange={(e) => updateFrameField(idx, 'kicker', e.target.value)}
                              placeholder="Label atas (kicker)"
                              className="w-full h-8 px-2.5 text-[11px] font-bold uppercase text-[#162A47] bg-[#FAF6F0] border border-[#D8CFC2] rounded-md"
                            />
                            <input
                              type="text"
                              value={frame.headline}
                              onChange={(e) => updateFrameField(idx, 'headline', e.target.value)}
                              placeholder="Headline frame"
                              className="w-full h-8 px-2.5 text-xs font-bold text-[#162A47] bg-white border border-[#D8CFC2] rounded-md"
                            />
                            <textarea
                              rows={2}
                              value={frame.body}
                              onChange={(e) => updateFrameField(idx, 'body', e.target.value)}
                              placeholder="Teks pendukung singkat"
                              className="w-full p-2 text-xs text-slate-700 bg-white border border-[#D8CFC2] rounded-md resize-none"
                            />
                            <input
                              type="text"
                              value={frame.stickerHint}
                              onChange={(e) => updateFrameField(idx, 'stickerHint', e.target.value)}
                              placeholder="Catatan stiker native IG"
                              className="w-full h-8 px-2.5 text-[11px] text-[#92400E] bg-amber-50 border border-amber-200 rounded-md"
                            />
                          </div>
                        ) : (
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#E87D1E]">
                              {frame.kicker}
                            </p>
                            <h3 className="text-sm font-bold text-[#162A47] leading-snug mt-0.5">
                              {frame.headline}
                            </h3>
                            {frame.body && (
                              <p className="text-xs text-slate-600 leading-relaxed mt-1">
                                {frame.body}
                              </p>
                            )}
                            {frame.recommendedLayout === 'story-versus' && (
                              <p className="text-[11px] font-semibold text-[#5B21B6] mt-1">
                                Label Duel: {frame.versusLabelA || 'OPSI A'} vs {frame.versusLabelB || 'OPSI B'}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-[#F0EAE0]">
                        <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 leading-snug">
                          <strong className="font-bold">Stiker IG:</strong> {frame.stickerHint}
                        </div>
                        <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50/80 border border-emerald-200/70 text-[11px] text-emerald-900 leading-snug">
                          <strong className="font-bold">Saran Foto:</strong> {frame.photoCue}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Manual Upload Checklist */}
              {result.uploadChecklist.length > 0 && (
                <div className="bg-white border border-[#E6DFD5] rounded-xl p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#162A47] mb-2">
                    <CheckCircle2 className="w-4 h-4 text-[#1A7A62]" />
                    <span>Checklist Upload Manual di Instagram (Rekomendasi Terbaik untuk Stiker Native)</span>
                  </div>
                  <ol className="space-y-1 text-xs text-slate-600 list-decimal list-inside">
                    {result.uploadChecklist.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-white border-t border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 text-xs font-semibold text-slate-600 hover:text-[#162A47] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Tutup
          </button>

          {result && editableFrames.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSave(false)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DB] border border-[#D8CFC2] rounded-lg transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1A7A62]" />
                <span>Simpan ke Antrean</span>
              </button>
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg shadow-xs transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Simpan &amp; Buka Visual Studio 9:16</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
