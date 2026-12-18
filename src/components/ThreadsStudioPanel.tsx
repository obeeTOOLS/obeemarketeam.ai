import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  AtSign,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  MessageSquarePlus,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { requestThreadsStory } from '../lib/apiClient';
import {
  BrandBrain,
  ContentQueueItem,
  OutputLanguage,
  QueueStatus,
  THREADS_MAX_POST_CHARS,
  ThreadsPostDraft,
  ThreadsStoryPerspective,
  ThreadsStoryStyle,
  extractScheduledTimeFromString,
  extractScheduledYmdDate,
  getBrandVisualIdentity,
  isPersonalBrand,
  parseThreadsPostsFromBody,
  serializeThreadsPostsToBody,
} from '../shared/marketingTypes';

interface ThreadsStudioPanelProps {
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  onSelectBrand: (brandId: string) => void;
  allQueueItems: ContentQueueItem[];
  onAddQueueItems: (items: ContentQueueItem[]) => void;
  onUpdateQueueItem: (item: ContentQueueItem) => void;
  onDeleteQueueItem: (id: string) => void;
  onNotify: (msg: string) => void;
  isViewer?: boolean;
  /** Optional non-Threads queue item sent via 1-click "Buat Utas Threads" */
  incomingSourceItem?: ContentQueueItem | null;
  onConsumeIncomingSource?: () => void;
}

function createEmptyPost(index: number, role?: string): ThreadsPostDraft {
  const defaultRole =
    role ||
    (index === 0 ? 'Hook Cerita' : index === 1 ? 'Alur & Realita' : index === 2 ? 'Titik Balik' : `Lanjutan ${index + 1}`);
  return {
    id: `tp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${index}`,
    role: defaultRole,
    text: '',
  };
}

function getDefaultScheduleDateYmd(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function normalizeBestTimeToHHMM(raw?: string): string {
  const match = /(\d{1,2})[:.](\d{2})/.exec(raw || '');
  if (!match) return '20:00';
  const hh = String(Math.min(23, Math.max(0, Number(match[1])))).padStart(2, '0');
  const mm = String(Math.min(59, Math.max(0, Number(match[2])))).padStart(2, '0');
  return `${hh}:${mm}`;
}

function normalizeBrandNameKey(name: string): string {
  return name.trim().toLowerCase();
}

function normalizeTitleCompare(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function ensureUniqueThreadsTitle(
  baseTitle: string,
  existingThreads: ContentQueueItem[],
  excludeId?: string | null
): string {
  const cleanBase = baseTitle.trim() || 'Utas Threads Baru';
  const existingKeys = new Set(
    existingThreads
      .filter((it) => !excludeId || it.id !== excludeId)
      .map((it) => normalizeTitleCompare(it.title))
  );
  if (!existingKeys.has(normalizeTitleCompare(cleanBase))) {
    return cleanBase;
  }
  let suffix = 2;
  while (suffix < 100) {
    const candidate = `${cleanBase} (${suffix})`;
    if (!existingKeys.has(normalizeTitleCompare(candidate))) {
      return candidate;
    }
    suffix += 1;
  }
  return `${cleanBase} (${Date.now().toString().slice(-4)})`;
}

export function ThreadsStudioPanel({
  brands,
  activeBrand,
  onSelectBrand,
  allQueueItems,
  onAddQueueItems,
  onUpdateQueueItem,
  onDeleteQueueItem,
  onNotify,
  isViewer = false,
  incomingSourceItem = null,
  onConsumeIncomingSource,
}: ThreadsStudioPanelProps) {
  const [selectedBrandId, setSelectedBrandId] = useState<string>(activeBrand.id);

  // Sync when activeBrand changes externally
  useEffect(() => {
    if (brands.some((b) => b.id === activeBrand.id)) {
      setSelectedBrandId(activeBrand.id);
    }
  }, [activeBrand.id, brands]);

  const studioBrand = useMemo(
    () => brands.find((b) => b.id === selectedBrandId) ?? activeBrand,
    [brands, selectedBrandId, activeBrand]
  );

  const brandVisual = useMemo(() => getBrandVisualIdentity(studioBrand), [studioBrand]);
  const brandHandle = useMemo(() => {
    const raw = (brandVisual.watermarkHandle || '').trim();
    if (raw) return raw.startsWith('@') ? raw : `@${raw}`;
    return `@${studioBrand.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'threads'}`;
  }, [brandVisual.watermarkHandle, studioBrand.brandName]);

  const brandInitial = (studioBrand.brandName.trim()[0] || 'T').toUpperCase();

  // Archive filters (isolated strictly to channel === 'Threads' for studioBrand)
  const [archiveSearch, setArchiveSearch] = useState('');
  const [archiveStatus, setArchiveStatus] = useState<'All' | QueueStatus>('All');

  // Count saved Threads items per brand for quick selector
  const threadsCountByBrandKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of allQueueItems) {
      if (item.channel.trim().toLowerCase() !== 'threads') continue;
      const key = normalizeBrandNameKey(item.brandName);
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [allQueueItems]);

  const brandThreadsItems = useMemo(() => {
    const targetKey = normalizeBrandNameKey(studioBrand.brandName);
    const q = archiveSearch.trim().toLowerCase();
    return allQueueItems
      .filter((item) => {
        if (item.channel.trim().toLowerCase() !== 'threads') return false;
        if (normalizeBrandNameKey(item.brandName) !== targetKey) return false;
        if (archiveStatus !== 'All' && item.status !== archiveStatus) return false;
        if (q) {
          const hay = `${item.title} ${item.body}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Date.parse(b.updatedAt || b.scheduledFor) - Date.parse(a.updatedAt || a.scheduledFor));
  }, [allQueueItems, studioBrand.brandName, archiveSearch, archiveStatus]);

  // Existing non-Threads items for this brand (for 1-click conversion from IG/Carousel/etc.)
  const convertibleSourceItems = useMemo(() => {
    const targetKey = normalizeBrandNameKey(studioBrand.brandName);
    return allQueueItems
      .filter(
        (item) =>
          item.channel.trim().toLowerCase() !== 'threads' &&
          normalizeBrandNameKey(item.brandName) === targetKey &&
          (item.title.trim().length > 0 || item.body.trim().length > 20)
      )
      .sort((a, b) => Date.parse(b.updatedAt || b.scheduledFor) - Date.parse(a.updatedAt || a.scheduledFor))
      .slice(0, 40);
  }, [allQueueItems, studioBrand.brandName]);

  // Editor state
  const [editingQueueId, setEditingQueueId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [topicTag, setTopicTag] = useState('');
  const [posts, setPosts] = useState<ThreadsPostDraft[]>(() => [
    createEmptyPost(0, 'Hook Cerita'),
    createEmptyPost(1, 'Alur & Realita'),
    createEmptyPost(2, 'Titik Balik'),
    createEmptyPost(3, 'Pemantik Reply'),
  ]);
  const [scheduledDate, setScheduledDate] = useState(getDefaultScheduleDateYmd);
  const [scheduledTime, setScheduledTime] = useState('20:00');
  const [draftStatus, setDraftStatus] = useState<QueueStatus>('Draft');
  const [storyNotes, setStoryNotes] = useState('');
  const [perspectiveUsed, setPerspectiveUsed] = useState('');

  // AI Generator state
  const [sourceMode, setSourceMode] = useState<'premise' | 'queue-item'>('premise');
  const [premiseInput, setPremiseInput] = useState('');
  const [selectedSourceId, setSelectedSourceId] = useState<string>('');
  const [perspective, setPerspective] = useState<ThreadsStoryPerspective>('auto');
  const [storyStyle, setStoryStyle] = useState<ThreadsStoryStyle>('micro-story');
  const [postCount, setPostCount] = useState<number>(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Copy, dirty & delete UI states
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Handle incoming 1-click conversion from Content Queue editor
  useEffect(() => {
    if (!incomingSourceItem) return;
    const matchedBrand = brands.find(
      (b) => normalizeBrandNameKey(b.brandName) === normalizeBrandNameKey(incomingSourceItem.brandName)
    );
    if (matchedBrand) {
      setSelectedBrandId(matchedBrand.id);
    }
    setEditingQueueId(null);
    setSourceMode('queue-item');
    setSelectedSourceId(incomingSourceItem.id);
    setPremiseInput('');
    setDraftTitle(incomingSourceItem.title);
    setHasUnsavedChanges(false);
    setGenError(null);
    setStoryNotes('');
    onConsumeIncomingSource?.();
  }, [incomingSourceItem, brands, onConsumeIncomingSource]);

  const selectedSourceItem = useMemo(
    () => allQueueItems.find((it) => it.id === selectedSourceId) ?? null,
    [allQueueItems, selectedSourceId]
  );

  const overLimitCount = useMemo(
    () => posts.filter((p) => p.text.length > THREADS_MAX_POST_CHARS).length,
    [posts]
  );

  const nonEmptyPostCount = useMemo(
    () => posts.filter((p) => p.text.trim().length > 0).length,
    [posts]
  );

  function resetToNewThread() {
    setEditingQueueId(null);
    setDraftTitle('');
    setTopicTag('');
    setPosts([
      createEmptyPost(0, 'Hook Cerita'),
      createEmptyPost(1, 'Alur & Realita'),
      createEmptyPost(2, 'Titik Balik'),
      createEmptyPost(3, 'Pemantik Reply'),
    ]);
    setScheduledDate(getDefaultScheduleDateYmd());
    setScheduledTime('20:00');
    setDraftStatus('Draft');
    setStoryNotes('');
    setPerspectiveUsed('');
    setHasUnsavedChanges(false);
    setConfirmDeleteId(null);
    setGenError(null);
  }

  function handleSelectBrandTab(brand: BrandBrain) {
    setSelectedBrandId(brand.id);
    onSelectBrand(brand.id);
    setSelectedSourceId('');
    setConfirmDeleteId(null);
    setEditingQueueId(null);
    setHasUnsavedChanges(false);
  }

  function loadSavedThreadsItem(item: ContentQueueItem) {
    const parsed = parseThreadsPostsFromBody(item.body);
    setEditingQueueId(item.id);
    setDraftTitle(item.title);
    setTopicTag(parsed.topicTag);
    setPosts(
      parsed.posts.length > 0
        ? parsed.posts
        : [createEmptyPost(0, 'Hook Cerita')]
    );
    setScheduledDate(extractScheduledYmdDate(item.scheduledFor) || getDefaultScheduleDateYmd());
    setScheduledTime(
      item.scheduledTime || extractScheduledTimeFromString(item.scheduledFor) || '20:00'
    );
    setDraftStatus(item.status);
    setStoryNotes('');
    setPerspectiveUsed('');
    setHasUnsavedChanges(false);
    setConfirmDeleteId(null);
    setGenError(null);
  }

  async function handleGenerateWithAi() {
    setGenError(null);
    const hasPremise = premiseInput.trim().length >= 8;
    const hasSource = sourceMode === 'queue-item' && Boolean(selectedSourceItem);

    if (!hasPremise && !hasSource) {
      setGenError(
        sourceMode === 'queue-item'
          ? 'Pilih salah satu draft konten di atas terlebih dahulu, atau tulis premis cerita.'
          : 'Tulis ide atau premis cerita singkat minimal 8 karakter terlebih dahulu.'
      );
      return;
    }

    setIsGenerating(true);
    try {
      const language: OutputLanguage = studioBrand.defaultLanguage === 'en' ? 'en' : 'id';
      const res = await requestThreadsStory({
        brand: studioBrand,
        topicOrPremise: premiseInput.trim() || undefined,
        sourceTitle: hasSource ? selectedSourceItem?.title : undefined,
        sourceBody: hasSource ? selectedSourceItem?.body : undefined,
        perspective,
        storyStyle,
        postCount,
        language,
      });

      const out = res.data;
      const generatedPosts: ThreadsPostDraft[] = out.posts.map((p, idx) => ({
        id: `tp_ai_${Date.now()}_${idx}`,
        role: p.role || `Post ${idx + 1}`,
        text: p.text,
      }));
      const nextDate = getDefaultScheduleDateYmd();
      const nextTime = normalizeBestTimeToHHMM(out.suggestedBestTime);
      const uniqueTitle = ensureUniqueThreadsTitle(
        out.title || `Utas Threads · ${studioBrand.brandName}`,
        brandThreadsItems
      );
      const cleanTopicTag = (out.topicTag || '').replace(/^#+/, '').trim();

      setDraftTitle(uniqueTitle);
      setTopicTag(cleanTopicTag);
      setPerspectiveUsed(out.perspectiveUsed);
      setStoryNotes(out.storyNotes);
      setScheduledDate(nextDate);
      setScheduledTime(nextTime);
      setDraftStatus('Draft');
      setPosts(generatedPosts);
      setConfirmDeleteId(null);

      // Always save newly generated thread as a SEPARATE draft in Arsip Threads so previous threads are never overwritten
      if (!isViewer && generatedPosts.some((p) => p.text.trim().length > 0)) {
        const nowIso = new Date().toISOString();
        const serializedBody = serializeThreadsPostsToBody(generatedPosts, cleanTopicTag);
        const newItem: ContentQueueItem = {
          id: `q_threads_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          brandName: studioBrand.brandName,
          agentSource: 'copywriter',
          channel: 'Threads',
          contentType: `Threads Story (${generatedPosts.length} Post)`,
          title: uniqueTitle,
          body: serializedBody,
          metadataSummary: `${generatedPosts.length} Post · Topic: ${cleanTopicTag || 'Umum'}`,
          scheduledFor: nextDate,
          scheduledTime: nextTime,
          status: 'Draft',
          revisionCount: 0,
          updatedAt: nowIso,
        };
        onAddQueueItems([newItem]);
        setEditingQueueId(newItem.id);
        setHasUnsavedChanges(false);
        onNotify(
          `Utas baru "${uniqueTitle}" (${generatedPosts.length} post) otomatis tersimpan di Arsip Threads — utas sebelumnya tetap aman.`
        );
      } else {
        setEditingQueueId(null);
        setHasUnsavedChanges(true);
        onNotify(
          `Utas Threads ${generatedPosts.length} post siap dipoles untuk ${studioBrand.brandName}.`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal menyusun utas Threads dengan AI.';
      setGenError(msg);
    } finally {
      setIsGenerating(false);
    }
  }

  function handleUpdatePostText(id: string, text: string) {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, text } : p)));
    setHasUnsavedChanges(true);
  }

  function handleUpdatePostRole(id: string, role: string) {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, role } : p)));
    setHasUnsavedChanges(true);
  }

  function handleInsertPostAfter(index: number) {
    setPosts((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, createEmptyPost(index + 1, 'Lanjutan'));
      return next;
    });
    setHasUnsavedChanges(true);
  }

  function handleMovePost(index: number, delta: -1 | 1) {
    setPosts((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setHasUnsavedChanges(true);
  }

  function handleRemovePost(index: number) {
    setPosts((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
    setHasUnsavedChanges(true);
  }

  async function copyText(text: string, key: string, label: string) {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId((curr) => (curr === key ? null : curr)), 1800);
      onNotify(`${label} berhasil disalin.`);
    } catch {
      onNotify('Gagal menyalin otomatis. Pilih teks lalu tekan Ctrl+C.');
    }
  }

  function handleSaveToQueue(statusOverride?: QueueStatus, forceCreateNew = false) {
    if (isViewer) {
      onNotify('Mode Viewer hanya dapat melihat & menyalin utas Threads.');
      return;
    }
    const cleanPosts = posts.filter((p) => p.text.trim().length > 0);
    if (cleanPosts.length === 0) {
      onNotify('Isi minimal 1 kartu post Threads sebelum menyimpan.');
      return;
    }

    const serializedBody = serializeThreadsPostsToBody(cleanPosts, topicTag);
    const rawTitle =
      draftTitle.trim() ||
      cleanPosts[0].text.split('\n')[0].trim().slice(0, 68) ||
      `Utas Threads · ${studioBrand.brandName}`;
    const finalStatus = statusOverride ?? draftStatus;
    const nowIso = new Date().toISOString();

    if (editingQueueId && !forceCreateNew) {
      const existing = allQueueItems.find((it) => it.id === editingQueueId);
      if (existing) {
        onUpdateQueueItem({
          ...existing,
          brandName: studioBrand.brandName,
          channel: 'Threads',
          contentType: `Threads Story (${cleanPosts.length} Post)`,
          title: rawTitle,
          body: serializedBody,
          metadataSummary: `${cleanPosts.length} Post · Topic: ${topicTag.trim() || 'Umum'}`,
          scheduledFor: scheduledDate || existing.scheduledFor,
          scheduledTime: scheduledTime || existing.scheduledTime || '20:00',
          status: finalStatus,
          publishedAt:
            finalStatus === 'Published' ? existing.publishedAt || nowIso : existing.publishedAt,
          revisionCount: (existing.revisionCount || 0) + 1,
          updatedAt: nowIso,
        });
        setDraftStatus(finalStatus);
        setHasUnsavedChanges(false);
        onNotify(
          finalStatus === 'Published'
            ? `Utas "${rawTitle}" ditandai sudah tayang.`
            : `Perubahan utas "${rawTitle}" tersimpan ke Arsip Threads.`
        );
        return;
      }
    }

    const uniqueTitle = ensureUniqueThreadsTitle(rawTitle, brandThreadsItems);
    const newItem: ContentQueueItem = {
      id: `q_threads_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      brandName: studioBrand.brandName,
      agentSource: 'copywriter',
      channel: 'Threads',
      contentType: `Threads Story (${cleanPosts.length} Post)`,
      title: uniqueTitle,
      body: serializedBody,
      metadataSummary: `${cleanPosts.length} Post · Topic: ${topicTag.trim() || 'Umum'}`,
      scheduledFor: scheduledDate || getDefaultScheduleDateYmd(),
      scheduledTime: scheduledTime || '20:00',
      status: finalStatus,
      publishedAt: finalStatus === 'Published' ? nowIso : undefined,
      revisionCount: 0,
      updatedAt: nowIso,
    };
    onAddQueueItems([newItem]);
    setEditingQueueId(newItem.id);
    setDraftTitle(uniqueTitle);
    setDraftStatus(finalStatus);
    setHasUnsavedChanges(false);
    onNotify(`Utas baru "${uniqueTitle}" disimpan ke Arsip Threads.`);
  }

  function handleConfirmDeleteSaved() {
    if (!editingQueueId || isViewer) return;
    onDeleteQueueItem(editingQueueId);
    onNotify('Draft utas Threads dihapus.');
    resetToNewThread();
  }

  const autoPerspectiveHint = isPersonalBrand(studioBrand)
    ? 'Auto: Personal ("Aku")'
    : 'Auto: Kasus Praktisi';

  return (
    <div className="p-4 sm:p-6 space-y-5 bg-[#FAF6F0]/40">
      {/* Top Workspace Header & Dedicated Brand Switcher (Zero mixing with other channels/brands) */}
      <div className="flex flex-col gap-3 pb-4 border-b border-[#E6DFD5]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#162A47] tracking-tight">
              Threads Story Studio
            </h2>
            <p className="text-xs text-[#475569] mt-0.5 max-w-2xl">
              Ruang tulis khusus utas cerita bersambung berkalimat pendek (batas 500 karakter/post). Arsip di sini hanya menampilkan kanal Threads milik brand terpilih agar tidak bercampur dengan antrean IG/Reels.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resetToNewThread}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#1A7A62]" />
              <span>Utas Baru</span>
            </button>
          </div>
        </div>

        {/* Dedicated Brand Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#64748B] mr-1">Fokus Brand:</span>
          {brands.map((brand) => {
            const active = brand.id === studioBrand.id;
            const count = threadsCountByBrandKey.get(normalizeBrandNameKey(brand.brandName)) ?? 0;
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => handleSelectBrandTab(brand)}
                className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#162A47] text-white border-[#162A47]'
                    : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47] hover:bg-[#FAF6F0]'
                }`}
              >
                <span>{brand.brandName}</span>
                <span
                  className={`font-mono tabular-nums text-[11px] ${
                    active ? 'text-[#5EEAD4]' : 'text-[#64748B]'
                  }`}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Editorial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Isolated Threads Archive for Selected Brand */}
        <aside className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E6DFD5] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#162A47]">
                Arsip Threads · {studioBrand.brandName}
              </div>
              <span className="font-mono tabular-nums text-[11px] text-[#64748B]">
                {brandThreadsItems.length} utas
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={archiveSearch}
                onChange={(e) => setArchiveSearch(e.target.value)}
                placeholder="Cari judul atau isi utas..."
                className="w-full h-8 pl-8 pr-3 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-4 gap-1 p-0.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
              {(
                [
                  { id: 'All', label: 'Semua' },
                  { id: 'Draft', label: 'Draft' },
                  { id: 'Scheduled', label: 'Jadwal' },
                  { id: 'Published', label: 'Tayang' },
                ] as Array<{ id: 'All' | QueueStatus; label: string }>
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setArchiveStatus(st.id)}
                  className={`h-6 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                    archiveStatus === st.id
                      ? 'bg-[#162A47] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#F0EAE0] max-h-[640px] overflow-y-auto">
            {brandThreadsItems.length === 0 ? (
              <div className="p-6 text-center space-y-2.5">
                <AtSign className="w-7 h-7 text-[#94A3B8] mx-auto" />
                <div className="text-xs font-semibold text-[#162A47]">
                  Belum ada arsip utas Threads untuk {studioBrand.brandName}
                </div>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  Tulis premis cerita di kanan atau konversi salah satu draft IG yang sudah ada dalam satu klik.
                </p>
              </div>
            ) : (
              brandThreadsItems.map((item) => {
                const parsed = parseThreadsPostsFromBody(item.body);
                const isSelected = editingQueueId === item.id;
                const ymd = extractScheduledYmdDate(item.scheduledFor);
                const time = item.scheduledTime || extractScheduledTimeFromString(item.scheduledFor);
                const statusLabel =
                  item.status === 'Published'
                    ? 'Tayang'
                    : item.status === 'Scheduled'
                      ? 'Terjadwal'
                      : 'Draft';
                const statusTone =
                  item.status === 'Published'
                    ? 'text-[#1A7A62]'
                    : item.status === 'Scheduled'
                      ? 'text-[#B45309]'
                      : 'text-[#64748B]';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => loadSavedThreadsItem(item)}
                    className={`w-full text-left p-3.5 transition-colors space-y-1.5 border-l-2 ${
                      isSelected
                        ? 'bg-[#E6F4F0]/60 border-[#1A7A62]'
                        : 'border-transparent hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-[#162A47] line-clamp-1">
                        {item.title}
                      </div>
                      {isSelected && (
                        <span className="text-[10px] font-bold text-[#1A7A62] shrink-0">
                          Dibuka
                        </span>
                      )}
                    </div>
                    {parsed.posts[0]?.text && (
                      <p className="text-[11px] text-[#475569] line-clamp-2 leading-relaxed">
                        {parsed.posts[0].text}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                      <span className={`font-semibold ${statusTone}`}>{statusLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{parsed.posts.length} post</span>
                      {ymd && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {ymd}
                            {time ? ` ${time}` : ''}
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT: AI Micro-Storytelling Generator + Connected Thread Card Editor */}
        <section className="lg:col-span-8 space-y-5">
          {/* AI Generator Box */}
          <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#162A47]">
                  Susun Utas Cerita dengan AI
                </h3>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Otomatis mengikuti karakter Brand Brain <strong>{studioBrand.brandName}</strong> dengan ritme kalimat pendek &amp; batas aman 500 karakter.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-0.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
                <button
                  type="button"
                  onClick={() => setSourceMode('premise')}
                  className={`h-7 px-2.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                    sourceMode === 'premise'
                      ? 'bg-[#162A47] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  Premis Cerita Baru
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('queue-item')}
                  className={`h-7 px-2.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                    sourceMode === 'queue-item'
                      ? 'bg-[#162A47] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  Dari Draft IG ({convertibleSourceItems.length})
                </button>
              </div>
            </div>

            {sourceMode === 'queue-item' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="threads-source-select"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Pilih Draft Konten {studioBrand.brandName} untuk Diubah ke Utas Threads
                </label>
                <select
                  id="threads-source-select"
                  value={selectedSourceId}
                  onChange={(e) => setSelectedSourceId(e.target.value)}
                  className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                >
                  <option value="">-- Pilih salah satu draft IG / Carousel / Artikel --</option>
                  {convertibleSourceItems.map((it) => (
                    <option key={it.id} value={it.id}>
                      [{it.channel}] {it.title}
                    </option>
                  ))}
                </select>
                {selectedSourceItem && (
                  <p className="text-[11px] text-[#64748B] line-clamp-2 pt-0.5">
                    Cuplikan sumber: {selectedSourceItem.body.replace(/\s+/g, ' ').slice(0, 180)}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="threads-premise-input"
                className="block text-xs font-semibold text-[#475569]"
              >
                {sourceMode === 'queue-item'
                  ? 'Catatan Tambahan / Sudut Cerita (Opsional)'
                  : 'Tulis Pengalaman, Premis, atau Ide Cerita Singkat'}
              </label>
              <textarea
                id="threads-premise-input"
                rows={3}
                value={premiseInput}
                onChange={(e) => setPremiseInput(e.target.value)}
                placeholder={
                  sourceMode === 'queue-item'
                    ? 'Contoh: Buat pembukanya dari percakapan nyata dengan pemilik UMKM yang sempat minder...'
                    : 'Contoh: Kemarin ada pemilik usaha cerita, follower baru 500 jadi ragu bisa jualan di IG. Padahal masalahnya bukan jumlah follower, tapi kontennya tidak pernah mengajak chat...'
                }
                className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none leading-relaxed"
              />
            </div>

            {/* Perspective, Style & Post Count Controls */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5 space-y-1">
                <span className="block text-[11px] font-semibold text-[#475569]">
                  Sudut Pandang Suara
                </span>
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'personal-aku', label: 'Pribadi ("Aku")' },
                      { id: 'practitioner-case', label: 'Kasus Praktisi' },
                    ] as Array<{ id: ThreadsStoryPerspective; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPerspective(opt.id)}
                      title={opt.id === 'auto' ? autoPerspectiveHint : opt.label}
                      className={`h-7 px-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap truncate ${
                        perspective === opt.id
                          ? 'bg-[#162A47] text-white'
                          : 'text-[#475569] hover:text-[#162A47]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-4 space-y-1">
                <label
                  htmlFor="threads-style-select"
                  className="block text-[11px] font-semibold text-[#475569]"
                >
                  Pola Cerita
                </label>
                <select
                  id="threads-style-select"
                  value={storyStyle}
                  onChange={(e) => setStoryStyle(e.target.value as ThreadsStoryStyle)}
                  className="w-full h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                >
                  <option value="micro-story">Cerita Bersambung (Kalimat Pendek)</option>
                  <option value="real-case">Studi Kasus Lapangan</option>
                  <option value="unpopular-opinion">Opini Jujur / Kontra-Arus</option>
                  <option value="discussion-spark">Cerita Pemantik Obrolan</option>
                </select>
              </div>

              <div className="md:col-span-3 space-y-1">
                <span className="block text-[11px] font-semibold text-[#475569]">
                  Jumlah Post
                </span>
                <div className="grid grid-cols-5 gap-1 p-0.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
                  {[3, 4, 5, 6, 7].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setPostCount(cnt)}
                      className={`h-7 text-xs font-mono font-bold tabular-nums rounded-md transition-colors ${
                        postCount === cnt
                          ? 'bg-[#162A47] text-white'
                          : 'text-[#475569] hover:text-[#162A47]'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {genError && (
              <div className="flex items-start gap-2 p-2.5 bg-[#FEF2F2] border border-[#DF5B42]/40 rounded-lg text-xs text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DF5B42]" />
                <span>{genError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-[#64748B]">
                {perspective === 'auto' ? autoPerspectiveHint : `Suara: ${perspective === 'personal-aku' ? 'Pribadi ("Aku")' : 'Kasus Praktisi'}`}
                {perspectiveUsed ? ` · Terakhir: ${perspectiveUsed}` : ''}
              </span>
              <button
                type="button"
                disabled={isGenerating || isViewer}
                onClick={() => void handleGenerateWithAi()}
                className="inline-flex items-center gap-2 h-9 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {isGenerating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {isGenerating ? 'Menyusun Utas Cerita...' : 'Susun Utas dengan AI'}
                </span>
              </button>
            </div>

            {storyNotes && (
              <div className="pt-2.5 border-t border-[#F0EAE0] text-xs text-[#475569] leading-relaxed">
                <strong className="text-[#162A47]">Catatan ritme:</strong> {storyNotes}
              </div>
            )}
          </div>

          {/* Connected Thread Card Editor */}
          <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5 space-y-5">
            {/* Save & Archive Status Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`font-semibold ${
                    editingQueueId
                      ? hasUnsavedChanges
                        ? 'text-[#B45309]'
                        : 'text-[#1A7A62]'
                      : 'text-[#64748B]'
                  }`}
                >
                  {editingQueueId
                    ? hasUnsavedChanges
                      ? 'Mengedit arsip · Ada perubahan belum disimpan'
                      : 'Tersimpan di Arsip Threads (klik arsip di kiri kapan saja untuk membuka ulang)'
                    : 'Draft baru · Klik Simpan ke Antrean atau Susun dengan AI (otomatis tersimpan sebagai arsip baru)'}
                </span>
              </div>
              {editingQueueId && (
                <button
                  type="button"
                  onClick={resetToNewThread}
                  className="text-[11px] font-semibold text-[#1A7A62] hover:underline whitespace-nowrap shrink-0"
                >
                  + Kosongkan untuk Utas Baru
                </button>
              )}
            </div>

            {/* Metadata & Scheduling Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pb-4 border-b border-[#E6DFD5]">
              <div className="sm:col-span-5">
                <label
                  htmlFor="threads-draft-title"
                  className="block text-[11px] font-semibold text-[#475569] mb-1"
                >
                  Judul Draft (Internal Antrean)
                </label>
                <input
                  id="threads-draft-title"
                  type="text"
                  value={draftTitle}
                  onChange={(e) => {
                    setDraftTitle(e.target.value);
                    setHasUnsavedChanges(true);
                  }}
                  placeholder="Contoh: 500 Follower Bisa Jadi Modal"
                  className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="threads-topic-tag"
                  className="block text-[11px] font-semibold text-[#475569] mb-1"
                >
                  1 Topic Tag (Tanpa #)
                </label>
                <input
                  id="threads-topic-tag"
                  type="text"
                  value={topicTag}
                  onChange={(e) => {
                    setTopicTag(e.target.value.replace(/^#+/, ''));
                    setHasUnsavedChanges(true);
                  }}
                  placeholder="Marketing UMKM"
                  className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Jadwal &amp; Status (WIB)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="date"
                    aria-label="Tanggal jadwal Threads"
                    value={scheduledDate}
                    onChange={(e) => {
                      setScheduledDate(e.target.value);
                      setHasUnsavedChanges(true);
                    }}
                    className="h-9 px-2 text-[11px] font-mono tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                  <input
                    type="time"
                    aria-label="Jam jadwal Threads"
                    value={scheduledTime}
                    onChange={(e) => {
                      setScheduledTime(e.target.value);
                      setHasUnsavedChanges(true);
                    }}
                    className="h-9 px-2 text-[11px] font-mono tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                  <select
                    aria-label="Status utas Threads"
                    value={draftStatus}
                    onChange={(e) => {
                      setDraftStatus(e.target.value as QueueStatus);
                      setHasUnsavedChanges(true);
                    }}
                    className="h-9 px-1.5 text-[11px] font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Scheduled">Jadwal</option>
                    <option value="Published">Tayang</option>
                  </select>
                </div>
              </div>
            </div>

            {overLimitCount > 0 && (
              <div className="flex items-center gap-2 p-2.5 bg-[#FEF2F2] border border-[#DF5B42]/40 rounded-lg text-xs text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#DF5B42]" />
                <span>
                  Ada <strong className="font-mono tabular-nums">{overLimitCount}</strong> post yang melebihi batas 500 karakter Threads. Pecah jadi 2 post atau ringkas kalimatnya.
                </span>
              </div>
            )}

            {/* Vertical Connected Threads Cards */}
            <div className="space-y-1">
              {posts.map((post, idx) => {
                const charLen = post.text.length;
                const isOver = charLen > THREADS_MAX_POST_CHARS;
                const isNear = !isOver && charLen >= 440;
                const isLast = idx === posts.length - 1;
                const copyKey = `post_${post.id}`;

                return (
                  <div key={post.id} className="flex gap-3">
                    {/* Authentic Threads Avatar + Vertical Connector Rail */}
                    <div className="flex flex-col items-center shrink-0 pt-1">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: brandVisual.primaryColor || '#162A47' }}
                      >
                        {brandInitial}
                      </div>
                      {!isLast && (
                        <div className="w-0.5 flex-1 min-h-[28px] bg-[#DDD4C7] my-1.5 rounded-full" />
                      )}
                    </div>

                    {/* Thread Post Card Body */}
                    <div className={`flex-1 min-w-0 ${isLast ? 'pb-1' : 'pb-4'}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="text-xs font-bold text-[#162A47] truncate">
                            {brandHandle}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                            {idx + 1}/{posts.length}
                          </span>
                          <span aria-hidden="true" className="text-[#CBD5E1]">
                            ·
                          </span>
                          <input
                            type="text"
                            value={post.role}
                            onChange={(e) => handleUpdatePostRole(post.id, e.target.value)}
                            aria-label={`Peran Post ${idx + 1}`}
                            className="w-32 sm:w-40 px-1.5 py-0.5 text-[11px] font-medium text-[#475569] bg-transparent hover:bg-[#FAF6F0] focus:bg-[#FAF6F0] border border-transparent focus:border-[#DDD4C7] rounded focus:outline-none"
                          />
                          {idx === 0 && topicTag.trim() && (
                            <span className="text-[11px] font-semibold text-[#1A7A62]">
                              › {topicTag.trim()}
                            </span>
                          )}
                        </div>

                        <div
                          className={`text-[11px] font-mono tabular-nums font-semibold ${
                            isOver
                              ? 'text-[#DC2626]'
                              : isNear
                                ? 'text-[#B45309]'
                                : 'text-[#64748B]'
                          }`}
                        >
                          {charLen} / {THREADS_MAX_POST_CHARS}
                          {isOver ? ' · Lewat batas' : ''}
                        </div>
                      </div>

                      <textarea
                        rows={4}
                        value={post.text}
                        onChange={(e) => handleUpdatePostText(post.id, e.target.value)}
                        placeholder={
                          idx === 0
                            ? 'Tulis kalimat pembuka yang langsung memancing penasaran...'
                            : isLast
                              ? 'Tutup dengan 1 pelajaran singkat dan pertanyaan ringan untuk memancing balasan...'
                              : 'Lanjutkan cerita dengan kalimat pendek dan jeda baris yang lega...'
                        }
                        className={`w-full px-3 py-2.5 text-[13px] text-[#162A47] bg-white border rounded-lg focus:outline-none leading-relaxed ${
                          isOver
                            ? 'border-[#DC2626] focus:border-[#DC2626]'
                            : 'border-[#DDD4C7] focus:border-[#1A7A62]'
                        }`}
                      />

                      {/* Card Quick Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            disabled={!post.text.trim()}
                            onClick={() =>
                              void copyText(post.text, copyKey, `Post ${idx + 1}/${posts.length}`)
                            }
                            className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md disabled:opacity-40 transition-colors whitespace-nowrap"
                          >
                            {copiedId === copyKey ? (
                              <Check className="w-3 h-3 text-[#1A7A62]" />
                            ) : (
                              <Copy className="w-3 h-3 text-[#64748B]" />
                            )}
                            <span>
                              {copiedId === copyKey ? 'Tersalin' : `Copy Post ${idx + 1}`}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleInsertPostAfter(idx)}
                            title="Tambahkan post lanjutan tepat di bawah kartu ini"
                            className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#1A7A62] hover:bg-[#E6F4F0] rounded-md transition-colors whitespace-nowrap"
                          >
                            <MessageSquarePlus className="w-3 h-3" />
                            <span>Sisipkan</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMovePost(idx, -1)}
                            title="Geser post ke atas"
                            aria-label="Geser post ke atas"
                            className="inline-flex items-center justify-center w-7 h-7 text-[#475569] hover:text-[#162A47] hover:bg-[#FAF6F0] rounded-md disabled:opacity-30 transition-colors"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isLast}
                            onClick={() => handleMovePost(idx, 1)}
                            title="Geser post ke bawah"
                            aria-label="Geser post ke bawah"
                            className="inline-flex items-center justify-center w-7 h-7 text-[#475569] hover:text-[#162A47] hover:bg-[#FAF6F0] rounded-md disabled:opacity-30 transition-colors"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={posts.length <= 1}
                            onClick={() => handleRemovePost(idx)}
                            title="Hapus kartu post ini"
                            aria-label="Hapus kartu post ini"
                            className="inline-flex items-center justify-center w-7 h-7 text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] rounded-md disabled:opacity-30 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Save & Export Toolbar */}
            <div className="pt-4 border-t border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={nonEmptyPostCount === 0}
                  onClick={() => {
                    const fullCopy = serializeThreadsPostsToBody(posts, topicTag);
                    void copyText(fullCopy, 'all_thread', 'Seluruh utas Threads');
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  {copiedId === 'all_thread' ? (
                    <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-[#64748B]" />
                  )}
                  <span>{copiedId === 'all_thread' ? 'Semua Tersalin' : 'Copy Semua Utas'}</span>
                </button>

                {editingQueueId && !isViewer && (
                  confirmDeleteId === editingQueueId ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleConfirmDeleteSaved}
                        className="inline-flex items-center gap-1 h-9 px-3 text-xs font-bold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap"
                      >
                        Konfirmasi Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-9 px-2.5 text-xs font-semibold text-[#475569] hover:text-[#162A47]"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(editingQueueId)}
                      className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] border border-[#FECACA] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Draft</span>
                    </button>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isViewer && draftStatus !== 'Published' && (
                  <button
                    type="button"
                    disabled={nonEmptyPostCount === 0}
                    onClick={() => handleSaveToQueue('Published')}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Tandai Tayang</span>
                  </button>
                )}

                {!isViewer && editingQueueId && (
                  <button
                    type="button"
                    disabled={nonEmptyPostCount === 0}
                    onClick={() => handleSaveToQueue(undefined, true)}
                    title="Simpan isi editor ini sebagai arsip Threads baru tanpa menimpa utas yang sedang dibuka"
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>Simpan sebagai Baru</span>
                  </button>
                )}

                {!isViewer && (
                  <button
                    type="button"
                    disabled={nonEmptyPostCount === 0}
                    onClick={() => handleSaveToQueue()}
                    className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#162A47] hover:bg-[#1E3A5F] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {editingQueueId ? (
                      <Save className="w-3.5 h-3.5" />
                    ) : (
                      <CalendarClock className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {editingQueueId ? 'Simpan Perubahan' : 'Simpan ke Antrean (Threads)'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
