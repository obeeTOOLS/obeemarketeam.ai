import {
  CalendarDays,
  Check,
  Download,
  ExternalLink,
  ImagePlus,
  Loader2,
  Play,
  PlusCircle,
  Wrench,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { requestContentCalendar } from '../lib/apiClient';
import { buildBusinessMachineMicroToolDeepLink } from '../lib/businessMachineBridge';
import { exportQueueToCsv } from '../lib/exporters';
import { generateAndUploadAutoPoster } from '../lib/posterRenderer';
import {
  getWibTodayYmd,
  type BrandBrain,
  type CalendarSlot,
  type CampaignKit,
  type ContentCalendarOutput,
  type ContentEvidenceAngle,
  type ContentQueueItem,
  type OutputLanguage,
} from '../shared/marketingTypes';
import {
  ContentEvidencePackCard,
  ContentSourceGroundingControl,
  parseContentReferenceUrls,
} from './ContentGroundingPanels';

interface ContentCalendarPanelProps {
  activeBrand: BrandBrain;
  campaigns: CampaignKit[];
  savedCalendar: ContentCalendarOutput | null;
  onSaveCalendar: (brandId: string, calendar: ContentCalendarOutput) => void;
  onAddQueueItems: (items: ContentQueueItem[]) => void;
  onSwitchToQueue?: () => void;
  onNotify: (message: string) => void;
}

const AVAILABLE_CHANNELS = ['Instagram', 'TikTok', 'LinkedIn', 'Email', 'Blog SEO'];

const SLOT_CADENCES = [
  { value: 12, label: '12 Slot (3x seminggu · Hemat Kuota)' },
  { value: 15, label: '15 Slot (Selang 2 hari · Seimbang)' },
  { value: 30, label: '30 Slot (1 konten/hari · Penuh 30 Hari)' },
];

function todayIsoDate(): string {
  return getWibTodayYmd();
}

function defaultThemeForBrand(brand: BrandBrain, latestCampaign?: CampaignKit): string {
  if (latestCampaign?.orchestratorBrief?.campaignName) {
    return `${latestCampaign.orchestratorBrief.campaignName} — Edukasi, Social Proof & Konversi 30 Hari`;
  }
  if (latestCampaign?.goal) {
    return `${latestCampaign.goal} — Kalender Konten 30 Hari`;
  }
  if (brand.defaultLanguage === 'en') {
    return `30-day organic authority, customer proof & sales calendar for ${brand.brandName}`;
  }
  return `Kalender 30 hari edukasi manfaat, testimoni, dan promo konversi untuk ${brand.brandName}`;
}

function slotToQueueItem(slot: CalendarSlot, brand: BrandBrain, idx: number): ContentQueueItem {
  const scheduledFor = `${slot.scheduledDate}T${/^\d{2}:\d{2}$/.test(slot.bestTime) ? slot.bestTime : '10:00'}`;
  const body = [
    `[HOOK] ${slot.hook}`,
    '',
    slot.captionBody,
    '',
    `[CTA] ${slot.cta}`,
    `[VISUAL CUE] ${slot.visualCue}`,
  ].join('\n');

  return {
    id: `q_cal_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    brandName: brand.brandName,
    title: `Hari ${String(slot.dayNumber).padStart(2, '0')} · ${slot.title}`,
    agentSource: 'copywriter',
    channel: slot.channel,
    contentType: `${slot.format} (${slot.pillar})`,
    body,
    metadataSummary: `Kalender 30 Hari · Minggu ${slot.weekNumber} · ${slot.pillar}`,
    status: 'Scheduled',
    scheduledFor,
    revisionCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

function pillarAccent(pillar: string): { text: string; bar: string } {
  const p = pillar.toLowerCase();
  if (p.includes('conver') || p.includes('promo')) {
    return { text: 'text-[#D26D14]', bar: 'bg-[#E87D1E]' };
  }
  if (p.includes('proof') || p.includes('social')) {
    return { text: 'text-[#1A7A62]', bar: 'bg-[#1A7A62]' };
  }
  if (p.includes('engag')) {
    return { text: 'text-[#162A47]', bar: 'bg-[#162A47]' };
  }
  return { text: 'text-[#0F766E]', bar: 'bg-[#0F766E]' };
}

export function ContentCalendarPanel({
  activeBrand,
  campaigns,
  savedCalendar,
  onSaveCalendar,
  onAddQueueItems,
  onSwitchToQueue,
  onNotify,
}: ContentCalendarPanelProps) {
  const latestBrandCampaign = useMemo(
    () => campaigns.find((c) => c.brandId === activeBrand.id),
    [campaigns, activeBrand.id]
  );

  const [monthTheme, setMonthTheme] = useState(() =>
    defaultThemeForBrand(activeBrand, latestBrandCampaign)
  );
  const [startDate, setStartDate] = useState(() => todayIsoDate());
  const [totalSlots, setTotalSlots] = useState<number>(15);
  const [selectedChannels, setSelectedChannels] = useState<string[]>([
    'Instagram',
    'TikTok',
    'Email',
  ]);
  const [language, setLanguage] = useState<OutputLanguage>(activeBrand.defaultLanguage);
  const [referenceUrlsText, setReferenceUrlsText] = useState('');
  const [includeDataComparison, setIncludeDataComparison] = useState(false);
  const [evidenceAngle, setEvidenceAngle] = useState<ContentEvidenceAngle>('balanced');
  const [marketRegion, setMarketRegion] = useState(
    activeBrand.defaultLanguage === 'en' ? 'Global' : 'Indonesia'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [weekFilter, setWeekFilter] = useState<number>(0); // 0 = All weeks
  const [queuedSlotKeys, setQueuedSlotKeys] = useState<Record<string, boolean>>({});
  const [posterProgress, setPosterProgress] = useState<{ done: number; total: number } | null>(null);

  useEffect(() => {
    setMonthTheme(defaultThemeForBrand(activeBrand, latestBrandCampaign));
    setLanguage(activeBrand.defaultLanguage);
    setMarketRegion(activeBrand.defaultLanguage === 'en' ? 'Global' : 'Indonesia');
    setWeekFilter(0);
    setError(null);
    setQueuedSlotKeys({});
  }, [activeBrand.id, latestBrandCampaign?.id]);

  function toggleChannel(ch: string) {
    setSelectedChannels((prev) => {
      if (prev.includes(ch)) {
        if (prev.length === 1) return prev; // Keep at least 1 channel
        return prev.filter((item) => item !== ch);
      }
      return [...prev, ch];
    });
  }

  async function handleGenerateCalendar(e: FormEvent) {
    e.preventDefault();
    if (!monthTheme.trim() || isGenerating) return;
    setIsGenerating(true);
    setError(null);

    try {
      const campaignContext = latestBrandCampaign
        ? [
            `Active Campaign Goal: ${latestBrandCampaign.goal}`,
            latestBrandCampaign.orchestratorBrief?.corePositioning
              ? `Positioning: ${latestBrandCampaign.orchestratorBrief.corePositioning}`
              : '',
            latestBrandCampaign.orchestratorBrief?.offerSummary
              ? `Offer: ${latestBrandCampaign.orchestratorBrief.offerSummary}`
              : '',
          ]
            .filter(Boolean)
            .join('\n')
        : undefined;

      const res = await requestContentCalendar({
        brand: activeBrand,
        monthTheme: monthTheme.trim(),
        startDate,
        totalSlots,
        channels: selectedChannels,
        campaignContext,
        language,
        referenceUrls: parseContentReferenceUrls(referenceUrlsText),
        includeDataComparison,
        evidenceAngle,
        marketRegion: marketRegion.trim() || undefined,
      });

      onSaveCalendar(activeBrand.id, res.data);
      setWeekFilter(0);
      setQueuedSlotKeys({});
      onNotify(
        `Kalender ${res.data.slots.length} slot konten untuk ${activeBrand.brandName} berhasil dibuat.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat kalender konten 30 hari.');
    } finally {
      setIsGenerating(false);
    }
  }

  function handlePushSingleSlot(slot: CalendarSlot, idx: number) {
    const item = slotToQueueItem(slot, activeBrand, idx);
    onAddQueueItems([item]);
    const key = `${slot.dayNumber}-${slot.scheduledDate}`;
    setQueuedSlotKeys((prev) => ({ ...prev, [key]: true }));
    onNotify(`"${slot.title}" dijadwalkan ke Content Queue (${slot.scheduledDate} ${slot.bestTime}).`);
  }

  function handlePushAllToQueue() {
    if (!savedCalendar || savedCalendar.slots.length === 0) return;
    const batch = savedCalendar.slots.map((slot, idx) =>
      slotToQueueItem(slot, activeBrand, idx)
    );
    onAddQueueItems(batch);
    const allKeys: Record<string, boolean> = {};
    savedCalendar.slots.forEach((s) => {
      allKeys[`${s.dayNumber}-${s.scheduledDate}`] = true;
    });
    setQueuedSlotKeys(allKeys);
    onNotify(
      `${batch.length} slot kalender langsung masuk ke Content Queue dengan status Scheduled.`
    );
  }

  async function handleAutoPosterAllToQueue() {
    if (!savedCalendar || savedCalendar.slots.length === 0 || posterProgress) return;
    const total = savedCalendar.slots.length;
    setError(null);
    setPosterProgress({ done: 0, total });

    try {
      const baseItems = savedCalendar.slots.map((slot, idx) =>
        slotToQueueItem(slot, activeBrand, idx)
      );
      const completedItems: ContentQueueItem[] = new Array(total);
      let doneCount = 0;
      let successPosterCount = 0;
      const concurrency = 3;

      for (let start = 0; start < total; start += concurrency) {
        const slice = baseItems.slice(start, start + concurrency);
        await Promise.all(
          slice.map(async (item, localIdx) => {
            const globalIdx = start + localIdx;
            try {
              const { imageUrl, aspectRatio } = await generateAndUploadAutoPoster(item, activeBrand);
              completedItems[globalIdx] = {
                ...item,
                imageUrl,
                imageAspectRatio: aspectRatio,
                updatedAt: new Date().toISOString(),
              };
              successPosterCount += 1;
            } catch {
              completedItems[globalIdx] = item;
            } finally {
              doneCount += 1;
              setPosterProgress({ done: doneCount, total });
            }
          })
        );
      }

      onAddQueueItems(completedItems);
      const allKeys: Record<string, boolean> = {};
      savedCalendar.slots.forEach((s) => {
        allKeys[`${s.dayNumber}-${s.scheduledDate}`] = true;
      });
      setQueuedSlotKeys(allKeys);
      onNotify(
        `${successPosterCount} dari ${total} poster otomatis (.JPEG) selesai dibuat & dijadwalkan ke Content Queue!`
      );
      if (onSwitchToQueue) {
        onSwitchToQueue();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat poster otomatis.');
    } finally {
      setPosterProgress(null);
    }
  }

  function handleExportCalendarCsv() {
    if (!savedCalendar || savedCalendar.slots.length === 0) return;
    const asQueue = savedCalendar.slots.map((slot, idx) =>
      slotToQueueItem(slot, activeBrand, idx)
    );
    exportQueueToCsv(asQueue);
    onNotify(`Kalender (${asQueue.length} slot) diekspor ke file CSV.`);
  }

  const visibleSlots = useMemo(() => {
    if (!savedCalendar) return [];
    if (weekFilter === 0) return savedCalendar.slots;
    return savedCalendar.slots.filter((s) => s.weekNumber === weekFilter);
  }, [savedCalendar, weekFilter]);

  return (
    <div className="p-6 space-y-6">
      {/* Generator Form */}
      <form
        onSubmit={handleGenerateCalendar}
        className="p-5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-4"
      >
        <div className="flex items-start gap-2.5">
          <CalendarDays className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-bold text-[#162A47]">
              Generator Kalender Konten 30 Hari Otonom — {activeBrand.brandName}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Menyusun jadwal konten 4 minggu yang seimbang (Awareness, Engagement, Social Proof, Conversion) lengkap dengan tanggal, jam tayang terbaik, hook, naskah siap pakai, dan CTA.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-6">
            <label htmlFor="cal-theme" className="block text-xs font-semibold text-[#162A47] mb-1">
              Tema / Fokus Bulanan
            </label>
            <input
              id="cal-theme"
              type="text"
              required
              disabled={isGenerating}
              value={monthTheme}
              onChange={(e) => setMonthTheme(e.target.value)}
              placeholder="Contoh: Edukasi manfaat harian + Promo gajian akhir bulan"
              className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="cal-start" className="block text-xs font-semibold text-[#162A47] mb-1">
              Tanggal Mulai
            </label>
            <input
              id="cal-start"
              type="date"
              disabled={isGenerating}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full h-10 px-3 font-mono text-xs tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="cal-cadence" className="block text-xs font-semibold text-[#162A47] mb-1">
              Kepadatan Jadwal
            </label>
            <select
              id="cal-cadence"
              disabled={isGenerating}
              value={totalSlots}
              onChange={(e) => setTotalSlots(Number(e.target.value))}
              className="w-full h-10 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            >
              {SLOT_CADENCES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <ContentSourceGroundingControl
          idPrefix="cal"
          referenceUrlsText={referenceUrlsText}
          onReferenceUrlsChange={setReferenceUrlsText}
          includeDataComparison={includeDataComparison}
          onIncludeDataComparisonChange={setIncludeDataComparison}
          evidenceAngle={evidenceAngle}
          onEvidenceAngleChange={setEvidenceAngle}
          marketRegion={marketRegion}
          onMarketRegionChange={setMarketRegion}
          disabled={isGenerating}
        />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#475569]">Kanal aktif:</span>
            {AVAILABLE_CHANNELS.map((ch) => {
              const active = selectedChannels.includes(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => toggleChannel(ch)}
                  className={`h-8 px-3 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#162A47] text-white border-[#162A47]'
                      : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1 p-0.5 bg-white border border-[#DDD4C7] rounded-lg">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                  language === 'id' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                  language === 'en' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="submit"
              disabled={isGenerating || !monthTheme.trim()}
              className="inline-flex items-center gap-2 h-10 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyusun {totalSlots} Slot...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Generate Kalender AI</span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-[#DF5B42]" role="alert">
            {error}
          </p>
        )}
      </form>

      {/* Calendar Output */}
      {!savedCalendar ? (
        <div className="p-10 text-center border border-dashed border-[#DDD4C7] rounded-xl space-y-2">
          <div className="w-10 h-1.5 rounded-full bg-[#1A7A62] mx-auto mb-2" aria-hidden="true" />
          <h3 className="text-sm font-bold text-[#162A47]">
            Belum Ada Kalender 30 Hari untuk {activeBrand.brandName}
          </h3>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            Pilih kepadatan jadwal &amp; kanal di atas, lalu klik <strong>Generate Kalender AI</strong> untuk menyusun rencana konten 1 bulan penuh yang bisa langsung masuk ke Content Queue.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Strategy Summary & Bulk Actions */}
          <div className="p-5 bg-white border border-[#E6DFD5] rounded-xl space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="font-mono text-xs text-[#1A7A62] font-semibold">
                  KALENDER AKTIF · {savedCalendar.slots.length} SLOT TERJADWAL
                </div>
                <h3 className="text-base font-bold text-[#162A47]">{savedCalendar.monthTheme}</h3>
                <p className="text-xs text-[#475569] leading-relaxed max-w-3xl">
                  {savedCalendar.strategySummary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={Boolean(posterProgress)}
                  onClick={handleAutoPosterAllToQueue}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {posterProgress ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>
                        Membuat Poster {posterProgress.done}/{posterProgress.total}...
                      </span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>1-Klik Poster &amp; Masuk Queue ({savedCalendar.slots.length})</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={Boolean(posterProgress)}
                  onClick={handlePushAllToQueue}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Masuk Queue Saja ({savedCalendar.slots.length})</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCalendarCsv}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh CSV Kalender</span>
                </button>
              </div>
            </div>

            {/* 4-Pillar Balance Metrics + Week Tabs */}
            <div className="pt-3 border-t border-[#E6DFD5] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span>
                  Awareness:{' '}
                  <strong className="font-mono tabular-nums text-[#0F766E]">
                    {savedCalendar.pillarDistribution.awareness}
                  </strong>
                </span>
                <span>
                  Engagement:{' '}
                  <strong className="font-mono tabular-nums text-[#162A47]">
                    {savedCalendar.pillarDistribution.engagement}
                  </strong>
                </span>
                <span>
                  Social Proof:{' '}
                  <strong className="font-mono tabular-nums text-[#1A7A62]">
                    {savedCalendar.pillarDistribution.socialProof}
                  </strong>
                </span>
                <span>
                  Conversion:{' '}
                  <strong className="font-mono tabular-nums text-[#D26D14]">
                    {savedCalendar.pillarDistribution.conversion}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
                {[0, 1, 2, 3, 4].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeekFilter(w)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      weekFilter === w
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    {w === 0 ? 'Semua' : `Minggu ${w}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {savedCalendar.evidencePack && (
            <ContentEvidencePackCard evidencePack={savedCalendar.evidencePack} />
          )}

          {/* Slot Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleSlots.map((slot, idx) => {
              const accent = pillarAccent(slot.pillar);
              const slotKey = `${slot.dayNumber}-${slot.scheduledDate}`;
              const isQueued = Boolean(queuedSlotKeys[slotKey]);

              return (
                <article
                  key={`${slotKey}-${idx}`}
                  className="bg-white border border-[#E6DFD5] rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`block w-6 h-1.5 rounded-full ${accent.bar}`}
                        />
                        <span className="font-mono text-xs font-bold text-[#162A47] tabular-nums">
                          H{String(slot.dayNumber).padStart(2, '0')}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {slot.scheduledDate} · {slot.bestTime}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#162A47]">
                        {slot.channel} · {slot.format}
                      </span>
                      <span className={`font-mono text-[11px] font-bold ${accent.text}`}>
                        {slot.pillar}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-[#162A47] leading-snug">{slot.title}</h4>

                    <p className="text-xs font-semibold text-[#D26D14] leading-relaxed">
                      Hook: “{slot.hook}”
                    </p>

                    <p className="text-xs text-[#334155] leading-relaxed whitespace-pre-line line-clamp-4">
                      {slot.captionBody}
                    </p>

                    <div className="text-[11px] text-[#475569] space-y-0.5 pt-1 border-t border-[#F1ECE4]">
                      <div>
                        <strong className="text-[#162A47]">CTA:</strong> {slot.cta}
                      </div>
                      <div>
                        <strong className="text-[#162A47]">Visual:</strong> {slot.visualCue}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E6DFD5] flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#64748B]">
                      Minggu {slot.weekNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={
                          buildBusinessMachineMicroToolDeepLink(activeBrand, {
                            channel: `${slot.channel} ${slot.format}`.trim(),
                            title: slot.title,
                            hook: slot.hook,
                            body: slot.captionBody,
                            cta: slot.cta,
                          }).url
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Jadikan slot konten ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)"
                        className="inline-flex items-center gap-1 h-7 px-2 text-xs font-semibold text-[#4338CA] bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE] rounded-md transition-colors whitespace-nowrap"
                      >
                        <Wrench className="w-3 h-3 text-[#4F46E5]" />
                        <span>Micro-Tool</span>
                        <ExternalLink className="w-2.5 h-2.5 text-[#6366F1]" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handlePushSingleSlot(slot, idx)}
                        className={`inline-flex items-center gap-1 h-7 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                          isQueued
                            ? 'bg-[#E6F4F0] text-[#1A7A62]'
                            : 'bg-[#FAF6F0] text-[#162A47] border border-[#DDD4C7] hover:bg-[#162A47] hover:text-white'
                        }`}
                      >
                        {isQueued ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Di Queue</span>
                          </>
                        ) : (
                          <>
                            <PlusCircle className="w-3.5 h-3.5" />
                            <span>Ke Queue</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
