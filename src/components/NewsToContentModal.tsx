import {
  AlertTriangle,
  Archive,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Layers,
  Link2,
  Loader2,
  MessageCircle,
  Newspaper,
  Pencil,
  RotateCcw,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { requestNewsToContent } from '../lib/apiClient';
import type {
  BrandBrain,
  BrandKnowledgeDocument,
  ContentQueueItem,
  NewsToContentFormat,
  NewsToContentGeneratedItem,
  NewsToContentOutput,
  NewsToContentPerspective,
} from '../shared/marketingTypes';

interface NewsToContentModalProps {
  brands: BrandBrain[];
  defaultBrand: BrandBrain;
  onAddItems: (items: ContentQueueItem[]) => void;
  onSaveBrand?: (brand: BrandBrain) => void;
  onOpenTeleprompterItem?: (item: ContentQueueItem) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

const FORMAT_OPTIONS: Array<{
  id: NewsToContentFormat;
  label: string;
  subtitle: string;
  badge: string;
  icon: typeof Layers;
}> = [
  {
    id: 'carousel',
    label: 'Carousel IG / LinkedIn',
    subtitle: '5–7 slide siap desain di Visual Studio',
    badge: 'Slide Carousel',
    icon: Layers,
  },
  {
    id: 'reels_script',
    label: 'Script Reels / TikTok',
    subtitle: 'Siap langsung baca di Teleprompter & Remote',
    badge: 'Video / Teleprompter',
    icon: Clapperboard,
  },
  {
    id: 'feed_caption',
    label: 'Caption Feed / Facebook',
    subtitle: 'Narasi hangat siap posting untuk IG & FB',
    badge: 'Feed Post',
    icon: Share2,
  },
  {
    id: 'whatsapp_broadcast',
    label: 'Broadcast Grup WhatsApp',
    subtitle: 'Ringkas, sopan & informatif untuk grup warga/anggota',
    badge: 'WhatsApp',
    icon: MessageCircle,
  },
  {
    id: 'article_summary',
    label: 'Ringkasan Artikel Web',
    subtitle: 'Siap tayang di blog / portal organisasi',
    badge: 'Artikel Web',
    icon: FileText,
  },
];

const PERSPECTIVE_OPTIONS: Array<{
  id: NewsToContentPerspective;
  label: string;
  description: string;
}> = [
  {
    id: 'community_story',
    label: 'Cerita Komunitas',
    description: 'Hangat, dekat, menonjolkan peran warga & dampak nyata',
  },
  {
    id: 'official_org',
    label: 'Resmi Organisasi / Humas',
    description: 'Rapi, kredibel & formal-hangat untuk instansi, desa, atau lembaga',
  },
  {
    id: 'educational_highlight',
    label: 'Edukasi & Praktik Baik',
    description: 'Mengambil pelajaran penting & inspirasi yang bisa ditiru',
  },
];

function formatExtractionModeLabel(mode: NewsToContentOutput['extractionMode']): string {
  switch (mode) {
    case 'url_context':
      return 'Dibaca langsung dari URL berita';
    case 'google_search':
      return 'Dirangkum via indeks Google Search';
    case 'pasted_text':
      return 'Dirangkum dari teks berita tempelan';
    case 'url_plus_text':
      return 'Gabungan URL berita + teks cadangan';
    default:
      return 'Fakta berita terverifikasi';
  }
}

function formatFormatLabel(format: NewsToContentFormat): string {
  return FORMAT_OPTIONS.find((opt) => opt.id === format)?.badge ?? format;
}

function buildQueueBodyForGeneratedItem(item: NewsToContentGeneratedItem): string {
  const cleanBody = item.body.trim();
  if (item.format === 'reels_script' || item.format === 'carousel') {
    return cleanBody;
  }
  if (item.format === 'whatsapp_broadcast') {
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

function buildQueueItemFromNews(
  item: NewsToContentGeneratedItem,
  brandName: string,
  sourceMediaName: string,
  index: number
): ContentQueueItem {
  const nowIso = new Date().toISOString();
  const { scheduledFor, scheduledTime } = buildScheduledSlot(index);
  const mediaLabel = sourceMediaName.trim() || 'Liputan Media';
  const visualHint = item.visualCue?.trim() ? ` · Visual: ${item.visualCue.trim().slice(0, 90)}` : '';
  return {
    id: `news_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    brandName,
    title: item.title.trim() || `Konten Berita — ${brandName}`,
    agentSource: 'copywriter',
    channel: item.channel.trim() || 'Instagram',
    contentType: item.contentType.trim() || formatFormatLabel(item.format),
    body: buildQueueBodyForGeneratedItem(item),
    metadataSummary: `Dari Berita · ${mediaLabel}${visualHint}`.slice(0, 240),
    status: 'Draft',
    scheduledFor,
    scheduledTime,
    mediaType: item.mediaType,
    revisionCount: 0,
    updatedAt: nowIso,
  };
}

export function NewsToContentModal({
  brands,
  defaultBrand,
  onAddItems,
  onSaveBrand,
  onOpenTeleprompterItem,
  onNotify,
  onClose,
}: NewsToContentModalProps) {
  const [selectedBrandId, setSelectedBrandId] = useState<string>(defaultBrand.id);
  const [newsUrl, setNewsUrl] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [showPastedText, setShowPastedText] = useState(false);
  const [selectedFormats, setSelectedFormats] = useState<NewsToContentFormat[]>([
    'carousel',
    'reels_script',
    'feed_caption',
    'whatsapp_broadcast',
  ]);
  const [perspective, setPerspective] = useState<NewsToContentPerspective>('community_story');
  const [includeSourceAttribution, setIncludeSourceAttribution] = useState(true);
  const [customAngle, setCustomAngle] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<NewsToContentOutput | null>(null);
  const [editableItems, setEditableItems] = useState<NewsToContentGeneratedItem[]>([]);
  const [selectedResultIndexes, setSelectedResultIndexes] = useState<number[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [archivedToBrandBrain, setArchivedToBrandBrain] = useState(false);

  const selectedBrand = useMemo(
    () => brands.find((b) => b.id === selectedBrandId) ?? defaultBrand,
    [brands, selectedBrandId, defaultBrand]
  );

  function toggleFormat(format: NewsToContentFormat) {
    setSelectedFormats((prev) => {
      if (prev.includes(format)) {
        if (prev.length === 1) return prev;
        return prev.filter((f) => f !== format);
      }
      return [...prev, format];
    });
  }

  async function handleGenerate() {
    const trimmedUrl = newsUrl.trim();
    const trimmedText = pastedText.trim();
    if (!trimmedUrl && trimmedText.length < 40) {
      setErrorMsg('Tempel link berita (URL) atau salin teks berita minimal 40 karakter terlebih dahulu.');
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
      const response = await requestNewsToContent({
        brand: selectedBrand,
        newsUrl: trimmedUrl || undefined,
        pastedText: trimmedText || undefined,
        formats: selectedFormats,
        perspective,
        includeSourceAttribution,
        customAngle: customAngle.trim() || undefined,
        language: selectedBrand.defaultLanguage ?? 'id',
      });
      const data = response.data;
      setResult(data);
      setEditableItems(data.generatedContents);
      setSelectedResultIndexes(data.generatedContents.map((_, idx) => idx));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membaca berita. Silakan coba lagi.';
      setErrorMsg(msg);
      if (
        msg.toLowerCase().includes('tempel') ||
        msg.toLowerCase().includes('blokir') ||
        msg.toLowerCase().includes('paywall') ||
        msg.toLowerCase().includes('tidak bisa membuka')
      ) {
        setShowPastedText(true);
      }
    } finally {
      setIsLoading(false);
    }
  }

  function toggleResultSelection(index: number) {
    setSelectedResultIndexes((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index].sort((a, b) => a - b)
    );
  }

  function handleUpdateEditableItem(
    index: number,
    patch: Partial<Pick<NewsToContentGeneratedItem, 'title' | 'body'>>
  ) {
    setEditableItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  }

  function handleCopyCardText(index: number) {
    const item = editableItems[index];
    if (!item) return;
    const text = buildQueueBodyForGeneratedItem(item);
    navigator.clipboard?.writeText(text);
    setCopiedIndex(index);
    onNotify(`Teks "${item.title}" disalin ke clipboard.`);
    setTimeout(() => setCopiedIndex(null), 1600);
  }

  function handleArchiveToBrandBrain() {
    if (!result || !onSaveBrand || archivedToBrandBrain) return;
    const existingDocs = selectedBrand.knowledgeDocs ?? [];
    if (existingDocs.length >= 10) {
      onNotify(
        `Pustaka Brand Brain "${selectedBrand.brandName}" sudah penuh (maks. 10 dokumen). Hapus 1 dokumen lama di tab Brand Brain jika ingin mengarsipkan berita baru.`
      );
      return;
    }

    const mediaName = result.sourceMediaName?.trim() || 'Liputan Media';
    const rawKeyPoints = (
      result.knowledgeDocDraft?.keyPoints?.length
        ? result.knowledgeDocDraft.keyPoints
        : result.keyFacts
    )
      .map((p) => p.trim())
      .filter(Boolean);

    const keyFactsAndProofPoints = result.sourceUrl?.trim()
      ? [...rawKeyPoints, `Sumber liputan (${mediaName}): ${result.sourceUrl.trim()}`]
      : rawKeyPoints;

    const newDoc: BrandKnowledgeDocument = {
      id: `news_doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fileName: `Liputan Media · ${mediaName}`.slice(0, 120),
      docTitle: (result.knowledgeDocDraft?.title || result.sourceTitle || 'Ringkasan Liputan Berita')
        .trim()
        .slice(0, 160),
      category: 'other',
      uploadedAt: new Date().toISOString(),
      brandStoryAndOverview: (result.knowledgeDocDraft?.summary || result.factualSummary || '')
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
    onNotify(`Ringkasan berita berhasil diarsipkan ke Pustaka Brand Brain "${selectedBrand.brandName}".`);
  }

  function handleInsertSelectedToQueue() {
    if (!result || selectedResultIndexes.length === 0) return;
    const chosenItems = selectedResultIndexes
      .map((idx) => editableItems[idx])
      .filter((item): item is NewsToContentGeneratedItem => Boolean(item));
    if (chosenItems.length === 0) return;

    const queueItems = chosenItems.map((item, idx) =>
      buildQueueItemFromNews(item, selectedBrand.brandName, result.sourceMediaName, idx)
    );
    onAddItems(queueItems);
    onNotify(
      `${queueItems.length} konten dari berita "${result.sourceMediaName || 'Media'}" masuk ke Content Queue (${selectedBrand.brandName}).`
    );
    onClose();
  }

  function handleInsertAndOpenTeleprompter(index: number) {
    if (!result || !onOpenTeleprompterItem) return;
    const item = editableItems[index];
    if (!item) return;
    const queueItem = buildQueueItemFromNews(
      item,
      selectedBrand.brandName,
      result.sourceMediaName,
      0
    );
    onAddItems([queueItem]);
    onNotify(`Script "${queueItem.title}" masuk ke Content Queue & dibuka di Teleprompter.`);
    onOpenTeleprompterItem(queueItem);
    onClose();
  }

  const allSelected =
    editableItems.length > 0 && selectedResultIndexes.length === editableItems.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1E33]/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Buat Konten dari Link Berita"
    >
      <div className="bg-[#FAF6F0] border border-[#DFD6C7] rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Navy Header */}
        <div className="bg-[#162A47] px-5 sm:px-6 py-4 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1A7A62] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Newspaper className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Buat Konten dari Link Berita
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                Tempel link liputan media kegiatan komunitas/organisasi — fakta asli dirangkum otomatis jadi Carousel, Script Teleprompter, Caption &amp; Broadcast WA.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {!result ? (
            <>
              {/* Brand Target & URL Row */}
              <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-1">
                    <label
                      htmlFor="news-brand-select"
                      className="block text-xs font-semibold text-[#162A47] mb-1.5"
                    >
                      Gaya Brand Brain
                    </label>
                    <select
                      id="news-brand-select"
                      value={selectedBrand.id}
                      onChange={(e) => setSelectedBrandId(e.target.value)}
                      disabled={isLoading}
                      className="w-full h-10 px-3 text-sm text-[#162A47] bg-[#FAF6F0] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1A7A62]"
                    >
                      {brands.map((brand) => (
                        <option key={brand.id} value={brand.id}>
                          {brand.brandName}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[#64748B] mt-1 line-clamp-1">
                      Tone: {selectedBrand.toneOfVoice.style || 'Sesuai profil brand'}
                    </p>
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor="news-url-input"
                      className="block text-xs font-semibold text-[#162A47] mb-1.5"
                    >
                      Link Berita (URL)
                    </label>
                    <div className="relative">
                      <Link2 className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="news-url-input"
                        type="url"
                        value={newsUrl}
                        onChange={(e) => setNewsUrl(e.target.value)}
                        disabled={isLoading}
                        placeholder="https://realita.co/baca-52794-desa-junrejo-mandiri-kelola-sampah..."
                        className="w-full h-10 pl-9 pr-9 text-sm text-[#162A47] bg-[#FAF6F0] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1A7A62]"
                      />
                      {newsUrl && !isLoading && (
                        <button
                          type="button"
                          onClick={() => setNewsUrl('')}
                          aria-label="Hapus URL"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#162A47]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1">
                      Mendukung media nasional, media lokal/daerah, maupun rilis pers publik.
                    </p>
                  </div>
                </div>

                {/* Expandable Fallback Pasted News Text */}
                <div className="pt-1 border-t border-[#F0EAE0]">
                  <button
                    type="button"
                    onClick={() => setShowPastedText((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1A7A62] hover:text-[#14634F]"
                  >
                    {showPastedText ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {showPastedText
                        ? 'Sembunyikan teks berita cadangan'
                        : 'Tempel teks berita manual (opsional jika situs berita memblokir akses otomatis)'}
                    </span>
                  </button>

                  {showPastedText && (
                    <div className="mt-2.5">
                      <textarea
                        value={pastedText}
                        onChange={(e) => setPastedText(e.target.value)}
                        disabled={isLoading}
                        rows={5}
                        placeholder="Salin-tempel isi artikel berita atau rilis pers di sini (opsional jika link berita sudah bisa diakses)..."
                        className="w-full p-3 text-xs sm:text-sm text-[#162A47] bg-[#FAF6F0] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1A7A62] leading-relaxed"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Format Multi-Select */}
              <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#162A47]">
                    1. Pilih Format Konten ({selectedFormats.length} dipilih)
                  </h3>
                  <span className="text-[11px] text-[#64748B]">
                    Bisa pilih lebih dari satu sekaligus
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
                        disabled={isLoading}
                        onClick={() => toggleFormat(opt.id)}
                        className={`text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${
                          active
                            ? 'bg-[#EEF8F5] border-[#1A7A62] ring-1 ring-[#1A7A62]/20'
                            : 'bg-[#FAF6F0]/60 border-[#E6DFD5] hover:border-[#C7BCAC]'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            active ? 'bg-[#1A7A62] text-white' : 'bg-white text-[#64748B] border border-[#E6DFD5]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[#162A47] leading-tight">
                              {opt.label}
                            </span>
                            {active && <Check className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />}
                          </div>
                          <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                            {opt.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Perspective & Options */}
              <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#162A47]">
                  2. Sudut Pandang &amp; Catatan Tambahan
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PERSPECTIVE_OPTIONS.map((opt) => {
                    const active = perspective === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isLoading}
                        onClick={() => setPerspective(opt.id)}
                        className={`text-left p-3 rounded-xl border transition-all ${
                          active
                            ? 'bg-[#162A47] border-[#162A47] text-white'
                            : 'bg-[#FAF6F0]/60 border-[#E6DFD5] text-[#162A47] hover:border-[#C7BCAC]'
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.label}</div>
                        <p
                          className={`text-[11px] mt-1 leading-snug ${
                            active ? 'text-slate-300' : 'text-[#64748B]'
                          }`}
                        >
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="news-custom-angle"
                      className="block text-xs font-semibold text-[#162A47] mb-1"
                    >
                      Pesan / Penekanan Khusus (Opsional)
                    </label>
                    <input
                      id="news-custom-angle"
                      type="text"
                      value={customAngle}
                      onChange={(e) => setCustomAngle(e.target.value)}
                      disabled={isLoading}
                      placeholder="Misal: Ajak warga ikut aksi minggu depan atau soroti peran relawan"
                      className="w-full h-9 px-3 text-xs sm:text-sm text-[#162A47] bg-[#FAF6F0] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1A7A62]"
                    />
                  </div>

                  <div className="flex items-end">
                    <label className="flex items-center gap-2.5 p-2.5 w-full rounded-lg bg-[#FAF6F0] border border-[#E6DFD5] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeSourceAttribution}
                        onChange={(e) => setIncludeSourceAttribution(e.target.checked)}
                        disabled={isLoading}
                        className="w-4 h-4 accent-[#1A7A62] rounded"
                      />
                      <span className="text-xs text-[#162A47] font-medium">
                        Cantumkan atribusi sumber media dengan sopan (mis. <em>Dilansir dari...</em>)
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                  <div className="leading-relaxed">{errorMsg}</div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Verified News Fact Card */}
              <div className="bg-white border border-[#D7E8E2] rounded-xl p-4 sm:p-5 space-y-3 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EEF8F5] text-[#1A7A62] font-semibold border border-[#CBE7DD]">
                        <Globe className="w-3 h-3" />
                        {result.sourceMediaName || 'Sumber Berita'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#FAF6F0] text-[#475569] border border-[#E6DFD5] font-medium">
                        {formatExtractionModeLabel(result.extractionMode)}
                      </span>
                      {result.publishedDateHint && (
                        <span className="text-[#64748B]">{result.publishedDateHint}</span>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#162A47] leading-snug">
                      {result.sourceTitle}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {result.sourceUrl && (
                      <a
                        href={result.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DB] border border-[#DDD3C5] rounded-lg"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Buka Berita</span>
                      </a>
                    )}

                    {onSaveBrand && (
                      <button
                        type="button"
                        onClick={handleArchiveToBrandBrain}
                        disabled={archivedToBrandBrain}
                        className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg transition-colors ${
                          archivedToBrandBrain
                            ? 'bg-[#EEF8F5] text-[#1A7A62] border border-[#BFE3D6]'
                            : 'bg-[#162A47] hover:bg-[#223C62] text-white'
                        }`}
                      >
                        {archivedToBrandBrain ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Tersimpan di Brand Brain</span>
                          </>
                        ) : (
                          <>
                            <Archive className="w-3.5 h-3.5 text-[#5EEAD4]" />
                            <span>Arsipkan ke Brand Brain</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                  {result.factualSummary}
                </p>

                {result.keyFacts.length > 0 && (
                  <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-lg p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#162A47] mb-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#1A7A62]" />
                      <span>Fakta Kunci dari Berita</span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#334155] list-disc list-inside">
                      {result.keyFacts.map((fact, idx) => (
                        <li key={idx} className="leading-snug">
                          {fact}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Generated Content Cards Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#162A47]">
                    Konten Siap Pakai ({selectedResultIndexes.length} / {editableItems.length} dipilih)
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Centang konten yang ingin dimasukkan ke Content Queue, atau salin langsung untuk Broadcast WhatsApp.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedResultIndexes(
                      allSelected ? [] : editableItems.map((_, idx) => idx)
                    )
                  }
                  className="text-xs font-semibold text-[#1A7A62] hover:underline"
                >
                  {allSelected ? 'Batal Pilih Semua' : 'Pilih Semua'}
                </button>
              </div>

              {/* Generated Cards List */}
              <div className="space-y-3">
                {editableItems.map((item, idx) => {
                  const isChecked = selectedResultIndexes.includes(idx);
                  const isEditing = editingIndex === idx;
                  const isCopied = copiedIndex === idx;
                  const isReels = item.format === 'reels_script';

                  return (
                    <div
                      key={`${item.format}-${idx}`}
                      className={`bg-white border rounded-xl overflow-hidden transition-all ${
                        isChecked
                          ? 'border-[#1A7A62] shadow-[0_2px_10px_rgba(26,122,98,0.08)]'
                          : 'border-[#E6DFD5] opacity-75'
                      }`}
                    >
                      <div className="px-4 py-3 bg-[#FAF6F0]/80 border-b border-[#EAE2D6] flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleResultSelection(idx)}
                            className="w-4 h-4 accent-[#1A7A62] rounded shrink-0"
                          />
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-[#162A47] text-white">
                              {formatFormatLabel(item.format)}
                            </span>
                            <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-white border border-[#DDD3C5] text-[#475569]">
                              {item.channel}
                            </span>
                            <span className="text-xs font-bold text-[#162A47] truncate">
                              {item.title}
                            </span>
                          </div>
                        </label>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isReels && onOpenTeleprompterItem && (
                            <button
                              type="button"
                              onClick={() => handleInsertAndOpenTeleprompter(idx)}
                              className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-md"
                            >
                              <Clapperboard className="w-3 h-3" />
                              <span>Buka Teleprompter</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingIndex(isEditing ? null : idx)}
                            className={`inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold rounded-md border ${
                              isEditing
                                ? 'bg-[#162A47] text-white border-[#162A47]'
                                : 'bg-white text-[#162A47] border-[#D8CFC2] hover:bg-[#FAF6F0]'
                            }`}
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{isEditing ? 'Selesai' : 'Edit'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyCardText(idx)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-white hover:bg-[#FAF6F0] border border-[#D8CFC2] rounded-md"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3 text-[#1A7A62]" />
                                <span className="text-[#1A7A62]">Disalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="p-4 space-y-2.5">
                        {isEditing ? (
                          <div className="space-y-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                Judul Konten
                              </label>
                              <input
                                type="text"
                                value={item.title}
                                onChange={(e) =>
                                  handleUpdateEditableItem(idx, { title: e.target.value })
                                }
                                className="w-full h-9 px-3 text-xs sm:text-sm font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1A7A62]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                Isi Naskah / Caption
                              </label>
                              <textarea
                                value={item.body}
                                onChange={(e) =>
                                  handleUpdateEditableItem(idx, { body: e.target.value })
                                }
                                rows={8}
                                className="w-full p-3 text-xs sm:text-sm text-[#162A47] bg-[#FAF6F0] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1A7A62] leading-relaxed font-sans"
                              />
                            </div>
                          </div>
                        ) : (
                          <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-[#1E293B] leading-relaxed max-h-64 overflow-y-auto pr-1">
                            {buildQueueBodyForGeneratedItem(item)}
                          </pre>
                        )}

                        {item.visualCue && (
                          <div className="pt-2 border-t border-[#F1EAE0] text-[11px] text-[#64748B]">
                            <strong className="text-[#162A47]">Arahan Visual:</strong> {item.visualCue}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Sticky Bottom Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3 shrink-0">
          {!result ? (
            <>
              <div className="text-xs text-[#64748B]">
                Fakta diambil langsung dari berita, tanpa mengarang data baru.
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isLoading}
                  className="h-10 px-4 text-xs font-semibold text-[#475569] hover:text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DB] border border-[#DDD3C5] rounded-lg disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isLoading || (!newsUrl.trim() && pastedText.trim().length < 40)}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs sm:text-sm font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 shadow-xs transition-colors"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Membaca berita &amp; meracik konten...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Rangkum Berita &amp; Buat Konten</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setEditableItems([]);
                  setSelectedResultIndexes([]);
                  setEditingIndex(null);
                }}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DB] border border-[#DDD3C5] rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ubah Sumber / Buat Ulang</span>
              </button>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 text-xs font-semibold text-[#475569] hover:text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DB] border border-[#DDD3C5] rounded-lg"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={handleInsertSelectedToQueue}
                  disabled={selectedResultIndexes.length === 0}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs sm:text-sm font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-40 shadow-xs transition-colors"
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
