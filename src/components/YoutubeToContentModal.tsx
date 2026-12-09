import {
  AlertTriangle,
  Archive,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Layers,
  Link2,
  Loader2,
  MessageCircle,
  Pencil,
  RotateCcw,
  Share2,
  Sparkles,
  Split,
  X,
  Youtube,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { requestYoutubeToContent } from '../lib/apiClient';
import {
  parseCanonicalYoutubeUrl,
  type BrandBrain,
  type BrandKnowledgeDocument,
  type ContentQueueItem,
  type YoutubeToContentFormat,
  type YoutubeToContentGeneratedItem,
  type YoutubeToContentOutput,
  type YoutubeToContentPerspective,
  type YoutubeToContentSplitMode,
} from '../shared/marketingTypes';

interface YoutubeToContentModalProps {
  brands: BrandBrain[];
  defaultBrand: BrandBrain;
  onAddItems: (items: ContentQueueItem[]) => void;
  onSaveBrand?: (brand: BrandBrain) => void;
  onOpenTeleprompterItem?: (item: ContentQueueItem) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

const FORMAT_OPTIONS: Array<{
  id: YoutubeToContentFormat;
  label: string;
  subtitle: string;
  badge: string;
  icon: typeof Layers;
}> = [
  {
    id: 'carousel',
    label: 'Carousel IG / LinkedIn',
    subtitle: '5–7 slide edukasi siap desain di Visual Studio',
    badge: 'Slide Carousel',
    icon: Layers,
  },
  {
    id: 'reels_script',
    label: 'Script Reels / TikTok',
    subtitle: 'Naskah 45–60 dtk siap baca di Teleprompter',
    badge: 'Video / Teleprompter',
    icon: Clapperboard,
  },
  {
    id: 'feed_caption',
    label: 'Caption Edukasi Feed',
    subtitle: 'Caption padat & mudah disimpan untuk IG / FB / LinkedIn',
    badge: 'Feed Post',
    icon: Share2,
  },
  {
    id: 'whatsapp_broadcast',
    label: 'Ringkasan Grup WhatsApp',
    subtitle: 'Ringkas & praktis untuk grup komunitas / siswa',
    badge: 'WhatsApp',
    icon: MessageCircle,
  },
  {
    id: 'article_summary',
    label: 'Artikel Edukasi Web',
    subtitle: 'Tutorial terstruktur siap tayang di blog / website',
    badge: 'Artikel Web',
    icon: FileText,
  },
];

const PERSPECTIVE_OPTIONS: Array<{
  id: YoutubeToContentPerspective;
  label: string;
  badge?: string;
  description: string;
}> = [
  {
    id: 'practitioner_adaptation',
    label: 'Adaptasi & Reaksi Praktisi',
    badge: 'Rekomendasi',
    description: 'Ambil intisari video lalu kemas ulang dengan sudut pandang & gaya Brand Brain Anda',
  },
  {
    id: 'step_by_step_tutorial',
    label: 'Tutorial Step-by-Step',
    description: 'Langkah praktis yang bisa langsung dipraktikkan audiens tanpa bertele-tele',
  },
  {
    id: 'key_takeaways',
    label: 'Poin Kunci & Insight Utama',
    description: 'Sari pati 3–5 pelajaran paling tajam dari video untuk konten high-save',
  },
];

function formatExtractionModeLabel(mode: YoutubeToContentOutput['extractionMode']): string {
  switch (mode) {
    case 'youtube_video':
      return 'Dibaca langsung dari video YouTube';
    case 'google_search':
      return 'Dirangkum via indeks video YouTube';
    case 'pasted_transcript':
      return 'Dirangkum dari transkrip / catatan tempelan';
    case 'video_plus_transcript':
      return 'Gabungan video YouTube + transkrip cadangan';
    default:
      return 'Materi video terverifikasi';
  }
}

function formatFormatLabel(format: YoutubeToContentFormat): string {
  return FORMAT_OPTIONS.find((opt) => opt.id === format)?.badge ?? format;
}

function buildQueueBodyForYoutubeItem(item: YoutubeToContentGeneratedItem): string {
  const cleanBody = item.body.trim();
  if (
    item.format === 'reels_script' ||
    item.format === 'carousel' ||
    item.format === 'whatsapp_broadcast'
  ) {
    return cleanBody;
  }
  const tags = (item.hashtags ?? [])
    .map((h) => h.trim())
    .filter(Boolean)
    .map((h) => (h.startsWith('#') ? h : `#${h.replace(/\s+/g, '')}`));
  if (tags.length === 0) return cleanBody;
  const tagLine = tags.join(' ');
  if (cleanBody.includes(tags[0])) return cleanBody;
  return `${cleanBody}\n\n${tagLine}`;
}

function buildScheduledSlot(index: number): { scheduledFor: string; scheduledTime: string } {
  const slots = ['10:00', '14:00', '18:30'];
  const dayOffset = Math.floor(index / slots.length);
  const timeStr = slots[index % slots.length];
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  const pad = (n: number) => String(n).padStart(2, '0');
  const ymd = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return {
    scheduledFor: `${ymd}T${timeStr}`,
    scheduledTime: timeStr,
  };
}

function buildQueueItemFromYoutube(
  item: YoutubeToContentGeneratedItem,
  brandName: string,
  channelName: string,
  index: number
): ContentQueueItem {
  const nowIso = new Date().toISOString();
  const { scheduledFor, scheduledTime } = buildScheduledSlot(index);
  const sourceLabel = channelName.trim() || 'YouTube';
  const ideaHint = item.ideaGroupLabel?.trim() ? ` · ${item.ideaGroupLabel.trim().slice(0, 60)}` : '';
  const visualHint = item.visualCue?.trim() ? ` · Visual: ${item.visualCue.trim().slice(0, 80)}` : '';
  return {
    id: `yt_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    brandName,
    title: item.title.trim() || `Konten YouTube — ${brandName}`,
    agentSource: 'copywriter',
    channel: item.channel.trim() || 'Instagram',
    contentType: item.contentType.trim() || formatFormatLabel(item.format),
    body: buildQueueBodyForYoutubeItem(item),
    metadataSummary: `Dari YouTube · ${sourceLabel}${ideaHint}${visualHint}`.slice(0, 240),
    status: 'Draft',
    scheduledFor,
    scheduledTime,
    mediaType: item.mediaType,
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

export function YoutubeToContentModal({
  brands,
  defaultBrand,
  onAddItems,
  onSaveBrand,
  onOpenTeleprompterItem,
  onNotify,
  onClose,
}: YoutubeToContentModalProps) {
  const [selectedBrandId, setSelectedBrandId] = useState<string>(defaultBrand.id);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [pastedTranscript, setPastedTranscript] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);
  const [splitMode, setSplitMode] = useState<YoutubeToContentSplitMode>('single_angle');
  const [selectedFormats, setSelectedFormats] = useState<YoutubeToContentFormat[]>([
    'carousel',
    'reels_script',
    'feed_caption',
  ]);
  const [perspective, setPerspective] = useState<YoutubeToContentPerspective>(
    'practitioner_adaptation'
  );
  const [includeSourceAttribution, setIncludeSourceAttribution] = useState(true);
  const [customAngle, setCustomAngle] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<YoutubeToContentOutput | null>(null);
  const [editableItems, setEditableItems] = useState<YoutubeToContentGeneratedItem[]>([]);
  const [selectedResultIndexes, setSelectedResultIndexes] = useState<number[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [archivedToBrandBrain, setArchivedToBrandBrain] = useState(false);

  const selectedBrand = useMemo(
    () => brands.find((b) => b.id === selectedBrandId) ?? defaultBrand,
    [brands, selectedBrandId, defaultBrand]
  );

  const parsedPreview = useMemo(() => parseCanonicalYoutubeUrl(youtubeUrl), [youtubeUrl]);

  function toggleFormat(format: YoutubeToContentFormat) {
    setSelectedFormats((prev) => {
      if (prev.includes(format)) {
        if (prev.length === 1) return prev;
        return prev.filter((f) => f !== format);
      }
      return [...prev, format];
    });
  }

  async function handleGenerate() {
    const trimmedUrl = youtubeUrl.trim();
    const trimmedTranscript = pastedTranscript.trim();
    if (!trimmedUrl && trimmedTranscript.length < 60) {
      setErrorMsg(
        'Tempel link video YouTube yang valid atau salin transkrip/catatan video minimal 60 karakter.'
      );
      return;
    }
    if (trimmedUrl && !parsedPreview) {
      setErrorMsg(
        'Format link YouTube belum valid. Gunakan link youtube.com/watch?v=..., youtu.be/..., atau youtube.com/shorts/...'
      );
      return;
    }
    const tsRegex = /^\d{1,2}:\d{2}(?::\d{2})?$/;
    if (startTime.trim() && !tsRegex.test(startTime.trim())) {
      setErrorMsg('Format waktu mulai tidak valid. Gunakan MM:SS atau HH:MM:SS (contoh: 04:00).');
      return;
    }
    if (endTime.trim() && !tsRegex.test(endTime.trim())) {
      setErrorMsg('Format waktu selesai tidak valid. Gunakan MM:SS atau HH:MM:SS (contoh: 10:30).');
      return;
    }
    if (selectedFormats.length === 0) {
      setErrorMsg('Pilih minimal 1 format konten untuk dibuat.');
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    setArchivedToBrandBrain(false);
    setEditingIndex(null);

    try {
      const response = await requestYoutubeToContent({
        brand: selectedBrand,
        youtubeUrl: parsedPreview?.canonicalUrl || undefined,
        startTime: startTime.trim() || undefined,
        endTime: endTime.trim() || undefined,
        pastedTranscript: trimmedTranscript || undefined,
        formats: selectedFormats,
        perspective,
        splitMode,
        includeSourceAttribution,
        customAngle: customAngle.trim() || undefined,
        language: selectedBrand.defaultLanguage,
      });

      const payload = response.data;
      if (!payload || !Array.isArray(payload.generatedContents) || payload.generatedContents.length === 0) {
        throw new Error('AI tidak mengembalikan draf konten. Coba ulangi beberapa saat lagi.');
      }

      setResult(payload);
      setEditableItems(payload.generatedContents);
      setSelectedResultIndexes(payload.generatedContents.map((_, idx) => idx));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal merangkum video YouTube menjadi naskah konten.';
      setErrorMsg(message);
      if (/transkrip|dibatasi|private|cadangan/i.test(message)) {
        setShowTranscript(true);
      }
    } finally {
      setIsLoading(false);
    }
  }

  function toggleResultIndex(idx: number) {
    setSelectedResultIndexes((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }

  function handleUpdateEditableItem(idx: number, patch: Partial<YoutubeToContentGeneratedItem>) {
    setEditableItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  function handleInsertSelectedToQueue() {
    if (!result) return;
    const chosen = editableItems.filter((_, idx) => selectedResultIndexes.includes(idx));
    if (chosen.length === 0) {
      setErrorMsg('Centang minimal 1 konten yang ingin dimasukkan ke Content Queue.');
      return;
    }

    const queueItems = chosen.map((item, idx) =>
      buildQueueItemFromYoutube(item, selectedBrand.brandName, result.sourceChannelName, idx)
    );
    onAddItems(queueItems);
    onNotify(
      `${queueItems.length} konten dari YouTube "${result.sourceTitle.slice(0, 48)}" masuk ke Content Queue (${selectedBrand.brandName}).`
    );
    onClose();
  }

  function handleArchiveToBrandBrain() {
    if (!result || !onSaveBrand || archivedToBrandBrain) return;
    const existingDocs = selectedBrand.knowledgeDocs ?? [];
    if (existingDocs.length >= 10) {
      onNotify(
        `Pustaka Brand Brain "${selectedBrand.brandName}" sudah penuh (maks. 10 dokumen). Hapus 1 dokumen lama di tab Brand Brain jika ingin mengarsipkan rangkuman video baru.`
      );
      return;
    }

    const channelName = result.sourceChannelName?.trim() || 'YouTube';
    const rawKeyPoints = (
      result.knowledgeDocDraft?.keyPoints?.length
        ? result.knowledgeDocDraft.keyPoints
        : result.keyTakeaways
    )
      .map((p) => p.trim())
      .filter(Boolean);

    const keyFactsAndProofPoints = result.sourceUrl?.trim()
      ? [...rawKeyPoints, `Sumber video (${channelName}): ${result.sourceUrl.trim()}`]
      : rawKeyPoints;

    const newDoc: BrandKnowledgeDocument = {
      id: `yt_doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fileName: `YouTube · ${channelName}`.slice(0, 120),
      docTitle: (result.knowledgeDocDraft?.title || result.sourceTitle || 'Rangkuman Video YouTube')
        .trim()
        .slice(0, 160),
      category: 'other',
      uploadedAt: new Date().toISOString(),
      brandStoryAndOverview: (result.knowledgeDocDraft?.summary || result.videoSummary || '')
        .trim()
        .slice(0, 2000),
      brandValues: [],
      taglines: [],
      keyProductsOrServices: [],
      visualAndPhotoGuidelines: '',
      keyFactsAndProofPoints: keyFactsAndProofPoints.slice(0, 12),
    };

    onSaveBrand({
      ...selectedBrand,
      knowledgeDocs: [newDoc, ...existingDocs],
      updatedAt: new Date().toISOString(),
    });
    setArchivedToBrandBrain(true);
    onNotify(`Rangkuman video diarsipkan ke Pustaka Brand Brain "${selectedBrand.brandName}".`);
  }

  function handleCopyItem(idx: number, item: YoutubeToContentGeneratedItem) {
    const fullText = buildQueueBodyForYoutubeItem(item);
    navigator.clipboard?.writeText(fullText);
    setCopiedIndex(idx);
    onNotify(`Naskah "${item.title}" disalin ke clipboard.`);
    setTimeout(() => setCopiedIndex(null), 1500);
  }

  function handleOpenInTeleprompter(item: YoutubeToContentGeneratedItem, idx: number) {
    if (!result || !onOpenTeleprompterItem) return;
    const queueItem = buildQueueItemFromYoutube(
      item,
      selectedBrand.brandName,
      result.sourceChannelName,
      idx
    );
    onAddItems([queueItem]);
    onNotify('Script Reels disimpan ke Content Queue & dibuka di Teleprompter.');
    onOpenTeleprompterItem(queueItem);
    onClose();
  }

  const expectedCountLabel =
    splitMode === 'split_3_ideas'
      ? '3 Ide Konten Terpisah'
      : `${selectedFormats.length} Format Konten`;

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1526]/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#FAF8F4] border border-[#DED5C5] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-[#162844] text-white px-4 sm:px-6 py-4 flex items-start justify-between gap-3 border-b border-[#29436B]">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#B91C1C] border border-[#FCA5A5]/35 flex items-center justify-center shrink-0 shadow-xs">
              <Youtube className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  Buat Konten dari Video YouTube
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#B91C1C]/35 text-[#FECACA] border border-[#FCA5A5]/30">
                  Edukasi &amp; Tutorial · 2 Kredit AI
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                Tempel link YouTube edukasi/tutorial → AI merangkum poin penting menjadi naskah siap pakai sesuai gaya Brand Brain Anda.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal Buat dari YouTube"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {!result ? (
            <>
              {/* Brand Selector */}
              <div className="bg-white border border-[#E5DEC9] rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#162844]">
                    Brand Brain Tujuan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Naskah diadaptasi menggunakan suara, sudut pandang, dan guardrail brand ini.
                  </p>
                </div>
                <select
                  value={selectedBrandId}
                  onChange={(e) => setSelectedBrandId(e.target.value)}
                  className="h-9 px-3 text-xs font-semibold text-[#162844] bg-[#FAF8F4] border border-[#D8CEBC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/25 sm:min-w-[220px]"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.brandName}
                    </option>
                  ))}
                </select>
              </div>

              {/* YouTube URL Input + Live Thumbnail Preview */}
              <div className="bg-white border border-[#E5DEC9] rounded-xl p-4 space-y-3">
                <label className="block">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#162844]">
                    <Link2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                    Link Video YouTube
                  </span>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="url"
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                      className="flex-1 h-10 px-3 text-sm text-[#162844] bg-[#FAF8F4] border border-[#D8CEBC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/25 focus:border-[#B91C1C]"
                    />
                    {youtubeUrl && (
                      <button
                        type="button"
                        onClick={() => setYoutubeUrl('')}
                        className="h-10 px-2.5 text-xs font-medium text-slate-500 hover:text-slate-700 bg-[#F3EFE6] rounded-lg"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </label>

                {parsedPreview && (
                  <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#FAF8F4] border border-[#E5DEC9]">
                    <img
                      src={parsedPreview.thumbnailUrl}
                      alt="Pratinjau thumbnail YouTube"
                      className="w-24 h-14 object-cover rounded-md border border-[#DED5C5] shrink-0 bg-slate-200"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#162844] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                        <span>Link YouTube valid terdeteksi</span>
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {parsedPreview.canonicalUrl}
                      </p>
                    </div>
                  </div>
                )}

                {/* Optional Timestamp Range */}
                <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-[#FAF8F4] border border-[#E5DEC9] rounded-lg p-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#162844] mb-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#B91C1C]" />
                      <span>Fokus Menit Tertentu (Opsional)</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                          Mulai (MM:SS)
                        </label>
                        <input
                          type="text"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                          placeholder="00:00"
                          className="w-full h-8 px-2.5 text-xs font-mono text-[#162844] bg-white border border-[#D8CEBC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                          Selesai (MM:SS)
                        </label>
                        <input
                          type="text"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                          placeholder="08:30"
                          className="w-full h-8 px-2.5 text-xs font-mono text-[#162844] bg-white border border-[#D8CEBC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="bg-[#FAF8F4] border border-[#E5DEC9] rounded-lg p-2.5 flex flex-col justify-center">
                    <p className="text-[11px] font-semibold text-[#162844]">
                      Tips Video Panjang / Webinar
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                      Untuk podcast atau webinar &gt;20 menit, isi rentang menit inti agar AI lebih cepat, akurat, dan fokus pada bagian terbaiknya.
                    </p>
                  </div>
                </div>

                {/* Collapsible Pasted Transcript Backup */}
                <div className="pt-1 border-t border-[#F0EAE0]">
                  <button
                    type="button"
                    onClick={() => setShowTranscript((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#162844] hover:text-[#B91C1C]"
                  >
                    {showTranscript ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                    <span>
                      Transkrip / Catatan Cadangan (Opsional — untuk video private atau poin tambahan)
                    </span>
                  </button>

                  {showTranscript && (
                    <div className="mt-2 space-y-1.5">
                      <textarea
                        rows={4}
                        value={pastedTranscript}
                        onChange={(e) => setPastedTranscript(e.target.value)}
                        placeholder="Tempel transkrip dari tombol 'Show transcript' di YouTube atau catatan poin penting yang ingin diprioritaskan AI..."
                        className="w-full p-3 text-xs text-[#162844] bg-[#FAF8F4] border border-[#D8CEBC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/25 leading-relaxed"
                      />
                      <p className="text-[11px] text-slate-500">
                        Jika diisi, AI akan memprioritaskan fakta dari teks ini. ({pastedTranscript.length.toLocaleString('id-ID')} karakter)
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Split Mode Toggle: 1 Focused Topic vs Split into 3 Distinct Ideas */}
              <div className="bg-white border border-[#E5DEC9] rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#162844] flex items-center gap-1.5">
                    <Split className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Strategi Pemecahan Materi</span>
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSplitMode('single_angle')}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      splitMode === 'single_angle'
                        ? 'bg-[#162844] text-white border-[#162844] shadow-xs'
                        : 'bg-[#FAF8F4] text-[#162844] border-[#E5DEC9] hover:border-[#B91C1C]/40'
                    }`}
                  >
                    <p className="text-xs font-bold">1 Topik Padat (Multi-Format)</p>
                    <p
                      className={`text-[11px] mt-0.5 leading-snug ${
                        splitMode === 'single_angle' ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      1 intisari utama video dibuat ke seluruh format yang Anda centang (misal Carousel + Reels + Caption).
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMode('split_3_ideas')}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      splitMode === 'split_3_ideas'
                        ? 'bg-[#162844] text-white border-[#162844] shadow-xs'
                        : 'bg-[#FAF8F4] text-[#162844] border-[#E5DEC9] hover:border-[#B91C1C]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold">Pecah 1 Video → 3 Ide Konten</p>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-sm ${
                          splitMode === 'split_3_ideas'
                            ? 'bg-[#E87D1E] text-white'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        Hemat Waktu
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-0.5 leading-snug ${
                        splitMode === 'split_3_ideas' ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      Cocok untuk video panjang: AI memisahkan 3 sub-topik unik menjadi 3 konten berbeda untuk jadwal terpisah.
                    </p>
                  </button>
                </div>
              </div>

              {/* Format Selection */}
              <div className="bg-white border border-[#E5DEC9] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#162844]">
                      Pilih Format Konten Output
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {splitMode === 'split_3_ideas'
                        ? 'Pilih 1–3 format acuan untuk mendistribusikan 3 ide konten yang dipecah.'
                        : 'Centang format yang ingin langsung dibuat dalam sekali proses.'}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-[#1A7A62] bg-[#E7F5F1] px-2.5 py-1 rounded-full">
                    {expectedCountLabel}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {FORMAT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = selectedFormats.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleFormat(opt.id)}
                        className={`text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${
                          active
                            ? 'bg-[#FEF2F2] border-[#B91C1C] ring-1 ring-[#B91C1C]/20'
                            : 'bg-[#FAF8F4] border-[#E5DEC9] hover:border-[#C5B9A5]'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            active
                              ? 'bg-[#B91C1C] text-white'
                              : 'bg-white text-slate-500 border border-[#E5DEC9]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[#162844] leading-tight">
                              {opt.label}
                            </span>
                            {active && <Check className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            {opt.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Perspective & Attribution */}
              <div className="bg-white border border-[#E5DEC9] rounded-xl p-4 space-y-3.5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#162844]">
                    Sudut Pandang &amp; Gaya Adaptasi
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2">
                    {PERSPECTIVE_OPTIONS.map((opt) => {
                      const active = perspective === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPerspective(opt.id)}
                          className={`text-left p-3 rounded-xl border transition-all ${
                            active
                              ? 'bg-[#162844] text-white border-[#162844]'
                              : 'bg-[#FAF8F4] text-[#162844] border-[#E5DEC9] hover:border-[#B91C1C]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs font-bold">{opt.label}</p>
                            {opt.badge && (
                              <span
                                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm ${
                                  active
                                    ? 'bg-[#2DD4BF]/20 text-[#99F6E4]'
                                    : 'bg-[#E7F5F1] text-[#0F766E]'
                                }`}
                              >
                                {opt.badge}
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[11px] mt-1 leading-snug ${
                              active ? 'text-slate-200' : 'text-slate-500'
                            }`}
                          >
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#162844]">
                      Fokus / Sudut Tambahan (Opsional)
                    </span>
                    <input
                      type="text"
                      value={customAngle}
                      onChange={(e) => setCustomAngle(e.target.value)}
                      placeholder="Contoh: Fokuskan ke pemula UMKM atau kaitkan dengan produk kami..."
                      className="mt-1 w-full h-9 px-3 text-xs text-[#162844] bg-[#FAF8F4] border border-[#D8CEBC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20"
                    />
                  </label>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#FAF8F4] border border-[#E5DEC9] cursor-pointer self-end h-9">
                    <input
                      type="checkbox"
                      checked={includeSourceAttribution}
                      onChange={(e) => setIncludeSourceAttribution(e.target.checked)}
                      className="w-4 h-4 rounded-sm accent-[#B91C1C]"
                    />
                    <span className="text-xs font-medium text-[#162844]">
                      Cantumkan referensi channel sumber dengan sopan
                    </span>
                  </label>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </>
          ) : (
            /* RESULT VIEW */
            <div className="space-y-4">
              {/* Video Summary & Key Takeaways Card */}
              <div className="bg-white border border-[#DED5C5] rounded-xl p-4 space-y-3 shadow-xs">
                <div className="flex flex-col sm:flex-row gap-3.5">
                  {result.thumbnailUrl && (
                    <img
                      src={result.thumbnailUrl}
                      alt={result.sourceTitle}
                      className="w-full sm:w-44 h-28 object-cover rounded-lg border border-[#DED5C5] shrink-0 bg-slate-200"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                        <Youtube className="w-3 h-3" />
                        {result.sourceChannelName}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E7F5F1] text-[#0F766E]">
                        {formatExtractionModeLabel(result.extractionMode)}
                      </span>
                      {result.timeRangeLabel && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F3EFE6] text-[#162844]">
                          <Clock className="w-3 h-3" />
                          Segmen {result.timeRangeLabel}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-[#162844] leading-snug">
                      {result.sourceTitle}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed">{result.videoSummary}</p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {result.sourceUrl && (
                        <a
                          href={result.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#162844] bg-[#FAF8F4] hover:bg-[#F0EAE0] border border-[#D8CEBC] rounded-lg"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Buka Video</span>
                        </a>
                      )}
                      {onSaveBrand && (
                        <button
                          type="button"
                          disabled={archivedToBrandBrain}
                          onClick={handleArchiveToBrandBrain}
                          className={`inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold rounded-lg border transition-colors ${
                            archivedToBrandBrain
                              ? 'bg-[#E7F5F1] text-[#0F766E] border-[#99F6E4]'
                              : 'bg-[#162844] hover:bg-[#1E365B] text-white border-[#162844]'
                          }`}
                        >
                          {archivedToBrandBrain ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Tersimpan di Brand Brain</span>
                            </>
                          ) : (
                            <>
                              <Archive className="w-3.5 h-3.5" />
                              <span>Arsipkan ke Brand Brain</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {result.keyTakeaways.length > 0 && (
                  <div className="pt-2.5 border-t border-[#F0EAE0]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#162844] flex items-center gap-1.5 mb-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#B91C1C]" />
                      <span>Poin Utama dari Video</span>
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {result.keyTakeaways.map((point, idx) => (
                        <li
                          key={idx}
                          className="text-xs text-slate-700 bg-[#FAF8F4] border border-[#EEE8DC] rounded-lg px-2.5 py-1.5 flex items-start gap-2"
                        >
                          <span className="text-[10px] font-bold text-[#B91C1C] mt-0.5 shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="leading-snug">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Generated Content Cards */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#162844]">
                    Naskah Siap Pakai ({selectedResultIndexes.length}/{editableItems.length} dipilih)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setErrorMsg(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#162844] hover:text-[#B91C1C]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Ubah Pengaturan / Video Lain</span>
                  </button>
                </div>

                {editableItems.map((item, idx) => {
                  const checked = selectedResultIndexes.includes(idx);
                  const isEditing = editingIndex === idx;
                  return (
                    <div
                      key={`${item.format}_${idx}`}
                      className={`bg-white rounded-xl border transition-all overflow-hidden ${
                        checked
                          ? 'border-[#162844]/40 shadow-xs'
                          : 'border-[#E5DEC9] opacity-65'
                      }`}
                    >
                      <div className="px-4 py-3 bg-[#FAF8F4] border-b border-[#EDE6D8] flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleResultIndex(idx)}
                            className="w-4 h-4 rounded-sm accent-[#162844] shrink-0"
                          />
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            {item.ideaGroupLabel && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
                                {item.ideaGroupLabel}
                              </span>
                            )}
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#162844] text-white">
                              {formatFormatLabel(item.format)}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              {item.channel}
                            </span>
                          </div>
                        </label>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingIndex(isEditing ? null : idx)}
                            className={`inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold rounded-lg border ${
                              isEditing
                                ? 'bg-[#162844] text-white border-[#162844]'
                                : 'bg-white text-[#162844] border-[#D8CEBC] hover:bg-[#F3EFE6]'
                            }`}
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{isEditing ? 'Selesai Edit' : 'Edit'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyItem(idx, item)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#162844] bg-white hover:bg-[#F3EFE6] border border-[#D8CEBC] rounded-lg"
                          >
                            {copiedIndex === idx ? (
                              <>
                                <Check className="w-3 h-3 text-[#1A7A62]" />
                                <span>Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                          {item.format === 'reels_script' && onOpenTeleprompterItem && (
                            <button
                              type="button"
                              onClick={() => handleOpenInTeleprompter(item, idx)}
                              className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg"
                            >
                              <Clapperboard className="w-3 h-3" />
                              <span>Teleprompter</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="p-4 space-y-2.5">
                        {isEditing ? (
                          <div className="space-y-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Judul Konten
                              </label>
                              <input
                                type="text"
                                value={item.title}
                                onChange={(e) =>
                                  handleUpdateEditableItem(idx, { title: e.target.value })
                                }
                                className="w-full h-9 px-3 text-xs font-semibold text-[#162844] bg-[#FAF8F4] border border-[#D8CEBC] rounded-lg"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Naskah Konten
                              </label>
                              <textarea
                                rows={7}
                                value={item.body}
                                onChange={(e) =>
                                  handleUpdateEditableItem(idx, { body: e.target.value })
                                }
                                className="w-full p-3 text-xs text-[#162844] bg-[#FAF8F4] border border-[#D8CEBC] rounded-lg leading-relaxed font-sans"
                              />
                            </div>
                          </div>
                        ) : (
                          <>
                            <h4 className="text-sm font-bold text-[#162844] leading-snug">
                              {item.title}
                            </h4>
                            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 leading-relaxed bg-[#FAF8F4] border border-[#EFE9DD] rounded-lg p-3 max-h-64 overflow-y-auto">
                              {buildQueueBodyForYoutubeItem(item)}
                            </pre>
                            {item.visualCue && (
                              <p className="text-[11px] text-slate-500">
                                <strong className="text-[#162844]">Saran Visual / B-Roll:</strong>{' '}
                                {item.visualCue}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-6 py-3.5 bg-white border-t border-[#DED5C5] flex flex-wrap items-center justify-between gap-2.5">
          {!result ? (
            <>
              <p className="text-[11px] text-slate-500">
                Mendukung YouTube reguler, Shorts, maupun link <span className="font-mono">youtu.be</span>.
              </p>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isLoading}
                  className="h-9 px-3.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-[#F3EFE6] rounded-lg disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 h-9 px-4 text-xs font-bold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg shadow-xs disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menonton &amp; Merangkum Video...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Rangkum &amp; Buat Naskah ({expectedCountLabel})</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-600">
                Brand tujuan: <strong className="text-[#162844]">{selectedBrand.brandName}</strong>
              </p>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-3.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-[#F3EFE6] rounded-lg"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={selectedResultIndexes.length === 0}
                  onClick={handleInsertSelectedToQueue}
                  className="inline-flex items-center gap-2 h-9 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg shadow-xs disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Masukkan {selectedResultIndexes.length} Konten ke Content Queue
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
