import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  QrCode,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { isStoryQueueItem } from '../lib/mobileHandoff';
import {
  extractScheduledTimeFromString,
  normalizeScheduledTime,
  type BrandBrain,
  type ContentQueueItem,
} from '../shared/marketingTypes';
import { extractScheduledYmd } from './QueueCalendarGrid';

interface DailyCommandCenterPanelProps {
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  items: ContentQueueItem[];
  canEdit: boolean;
  onOpenVisualStudio: (itemId: string) => void;
  onOpenMobileHandoff: (item: ContentQueueItem) => void;
  onQuickMarkPublished: (item: ContentQueueItem) => void;
  onOpenQuickStoryForBrand: (brandName?: string) => void;
  onApplyTodayFilter: () => void;
}

function getLocalTodayYmd(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function getOffsetLocalYmd(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function hasVisualAsset(item: ContentQueueItem): boolean {
  if (item.imageUrl && item.imageUrl.trim().length > 0) return true;
  if (Array.isArray(item.carouselImageUrls) && item.carouselImageUrls.length > 0) return true;
  if (item.videoUrl && item.videoUrl.trim().length > 0) return true;
  return false;
}

export function DailyCommandCenterPanel({
  brands,
  activeBrand,
  items,
  canEdit,
  onOpenVisualStudio,
  onOpenMobileHandoff,
  onQuickMarkPublished,
  onOpenQuickStoryForBrand,
  onApplyTodayFilter,
}: DailyCommandCenterPanelProps) {
  const [scope, setScope] = useState<'all' | 'active'>('all');
  const [collapsed, setCollapsed] = useState(false);

  const todayYmd = getLocalTodayYmd();
  const next3DaysYmd = getOffsetLocalYmd(3);

  const scopedItems = useMemo(() => {
    if (scope === 'active') {
      const target = activeBrand.brandName.trim().toLowerCase();
      return items.filter((i) => i.brandName.trim().toLowerCase() === target);
    }
    return items;
  }, [items, scope, activeBrand.brandName]);

  const scopedBrands = useMemo(() => {
    if (scope === 'active') return [activeBrand];
    return brands;
  }, [brands, scope, activeBrand]);

  const stats = useMemo(() => {
    const todayItems: ContentQueueItem[] = [];
    const overdueItems: ContentQueueItem[] = [];
    const missingVisualSoon: ContentQueueItem[] = [];
    const readyForMobile: ContentQueueItem[] = [];
    const storyBrandsToday = new Set<string>();

    for (const item of scopedItems) {
      const ymd = extractScheduledYmd(item.scheduledFor);
      const isPublished = item.status === 'Published';
      const hasVisual = hasVisualAsset(item);
      const isStory = isStoryQueueItem(item);

      if (ymd === todayYmd) {
        todayItems.push(item);
        if (isStory) {
          storyBrandsToday.add(item.brandName.trim().toLowerCase());
        }
      } else if (ymd && ymd < todayYmd && !isPublished) {
        overdueItems.push(item);
      }

      if (
        !isPublished &&
        !hasVisual &&
        ((ymd && ymd <= next3DaysYmd) ||
          item.status === 'In Production' ||
          item.status === 'Approved' ||
          item.status === 'Scheduled')
      ) {
        missingVisualSoon.push(item);
      }

      if (!isPublished && (isStory || hasVisual)) {
        if (ymd === todayYmd || item.status === 'Approved' || item.status === 'Scheduled') {
          readyForMobile.push(item);
        }
      }
    }

    const brandsMissingStoryToday = scopedBrands.filter(
      (b) => !storyBrandsToday.has(b.brandName.trim().toLowerCase())
    );

    const todayPublishedCount = todayItems.filter((i) => i.status === 'Published').length;
    const todayPendingItems = todayItems.filter((i) => i.status !== 'Published');

    // Priority task list: today pending first (by time), then overdue, then urgent missing visuals
    const priorityMap = new Map<string, { item: ContentQueueItem; urgencyLabel: string; urgencyTone: 'amber' | 'red' | 'emerald' | 'violet' }>();

    const sortedTodayPending = [...todayPendingItems].sort((a, b) => {
      const ta = normalizeScheduledTime(a.scheduledTime || extractScheduledTimeFromString(a.scheduledFor) || '23:59');
      const tb = normalizeScheduledTime(b.scheduledTime || extractScheduledTimeFromString(b.scheduledFor) || '23:59');
      return ta.localeCompare(tb);
    });

    for (const it of sortedTodayPending) {
      const hhmm = it.scheduledTime || extractScheduledTimeFromString(it.scheduledFor);
      const isSt = isStoryQueueItem(it);
      priorityMap.set(it.id, {
        item: it,
        urgencyLabel: hhmm ? `Hari Ini · ${normalizeScheduledTime(hhmm)} WIB` : 'Hari Ini',
        urgencyTone: isSt ? 'violet' : 'emerald',
      });
    }
    for (const it of overdueItems.slice(0, 3)) {
      if (!priorityMap.has(it.id)) {
        const ymd = extractScheduledYmd(it.scheduledFor);
        priorityMap.set(it.id, {
          item: it,
          urgencyLabel: ymd ? `Terlewat (${ymd.slice(5)})` : 'Terlewat',
          urgencyTone: 'red',
        });
      }
    }
    for (const it of missingVisualSoon.slice(0, 4)) {
      if (!priorityMap.has(it.id)) {
        priorityMap.set(it.id, {
          item: it,
          urgencyLabel: 'Belum Ada Visual',
          urgencyTone: 'amber',
        });
      }
    }

    return {
      todayTotal: todayItems.length,
      todayPublishedCount,
      todayPendingCount: todayPendingItems.length,
      overdueCount: overdueItems.length,
      missingVisualCount: missingVisualSoon.length,
      readyForMobileCount: readyForMobile.length,
      brandsMissingStoryToday,
      priorityTasks: Array.from(priorityMap.values()).slice(0, 5),
    };
  }, [scopedItems, scopedBrands, todayYmd, next3DaysYmd]);

  const formattedToday = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }, []);

  return (
    <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(22,42,71,0.04)]">
      {/* Top Bar */}
      <div className="px-4 py-3 sm:px-5 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#162A47] flex items-center justify-center shrink-0">
            <CalendarCheck2 className="w-4 h-4 text-[#5EEAD4]" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[#162A47] leading-tight">
                Fokus Hari Ini
              </h2>
              <span className="text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] px-2 py-0.5 rounded-md">
                {formattedToday}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Ringkasan jadwal tayang hari ini, visual yang perlu dilengkapi, dan kesiapan IG Story.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#D8CFC2] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
                scope === 'all'
                  ? 'bg-[#162A47] text-white'
                  : 'text-slate-600 hover:text-[#162A47]'
              }`}
            >
              Semua Brand ({brands.length})
            </button>
            <button
              type="button"
              onClick={() => setScope('active')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors max-w-[140px] truncate ${
                scope === 'active'
                  ? 'bg-[#162A47] text-white'
                  : 'text-slate-600 hover:text-[#162A47]'
              }`}
            >
              {activeBrand.brandName}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Tampilkan Fokus Hari Ini' : 'Lipat Fokus Hari Ini'}
            className="h-8 px-2 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-[#162A47] bg-white border border-[#D8CFC2] rounded-lg"
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{collapsed ? 'Buka' : 'Lipat'}</span>
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-4 sm:p-5 space-y-4">
          {/* 4 Actionable KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onApplyTodayFilter}
              className="text-left p-3 rounded-xl border border-[#E6DFD5] bg-[#FAF6F0]/55 hover:border-[#1A7A62]/50 hover:bg-[#E6F4F0]/35 transition-colors"
            >
              <p className="text-[11px] font-bold text-slate-500">Jadwal Hari Ini</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-[#162A47] tabular-nums">
                  {stats.todayTotal}
                </span>
                <span className="text-[11px] font-semibold text-[#1A7A62]">
                  {stats.todayPublishedCount} selesai
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {stats.overdueCount > 0
                  ? `+ ${stats.overdueCount} jadwal terlewat`
                  : stats.todayPendingCount > 0
                    ? `${stats.todayPendingCount} menunggu tayang`
                    : 'Semua jadwal hari ini aman'}
              </p>
            </button>

            <div className="p-3 rounded-xl border border-[#E6DFD5] bg-[#FAF6F0]/55">
              <p className="text-[11px] font-bold text-slate-500">Perlu Visual / Foto</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  className={`text-xl font-extrabold tabular-nums ${
                    stats.missingVisualCount > 0 ? 'text-[#C2410C]' : 'text-[#1A7A62]'
                  }`}
                >
                  {stats.missingVisualCount}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">konten dekat</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {stats.missingVisualCount > 0
                  ? 'Bisa isi cepat pakai AI Auto-Match Drive'
                  : 'Semua jadwal dekat sudah bervisual'}
              </p>
            </div>

            <div className="p-3 rounded-xl border border-[#E6DFD5] bg-[#FAF6F0]/55">
              <p className="text-[11px] font-bold text-slate-500">Siap Upload HP (QR)</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-[#162A47] tabular-nums">
                  {stats.readyForMobileCount}
                </span>
                <span className="text-[11px] font-semibold text-[#1A7A62]">siap scan</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Scan QR untuk simpan ke galeri &amp; tempel stiker
              </p>
            </div>

            <div className="p-3 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/70 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-bold text-[#5B21B6]">IG Story Hari Ini</p>
                <p className="text-xs font-bold text-[#162A47] mt-1 leading-snug">
                  {stats.brandsMissingStoryToday.length === 0
                    ? 'Semua brand sudah punya Story!'
                    : `${stats.brandsMissingStoryToday.length} brand belum ada Story`}
                </p>
              </div>
              {canEdit && stats.brandsMissingStoryToday.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenQuickStoryForBrand(stats.brandsMissingStoryToday[0]?.brandName)
                  }
                  className="mt-2 inline-flex items-center justify-center gap-1 h-7 px-2.5 text-[11px] font-bold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg w-fit"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Buat Story Cepat</span>
                </button>
              )}
            </div>
          </div>

          {/* Priority Action List */}
          {stats.priorityTasks.length > 0 ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Prioritas Aksi Sekarang ({stats.priorityTasks.length})
                </span>
                {stats.brandsMissingStoryToday.length > 0 && scope === 'all' && (
                  <span className="text-[11px] text-[#5B21B6] font-medium truncate max-w-[60%] hidden sm:inline">
                    Belum ada Story hari ini:{' '}
                    <strong>
                      {stats.brandsMissingStoryToday
                        .slice(0, 3)
                        .map((b) => b.brandName)
                        .join(', ')}
                      {stats.brandsMissingStoryToday.length > 3 ? '...' : ''}
                    </strong>
                  </span>
                )}
              </div>

              <div className="divide-y divide-[#EFE7DB] border border-[#E6DFD5] rounded-xl overflow-hidden bg-white">
                {stats.priorityTasks.map(({ item, urgencyLabel, urgencyTone }) => {
                  const hasVisual = hasVisualAsset(item);
                  const isStory = isStoryQueueItem(item);
                  const badgeTone =
                    urgencyTone === 'red'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : urgencyTone === 'amber'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : urgencyTone === 'violet'
                          ? 'bg-[#F5F3FF] text-[#5B21B6] border-[#DDD6FE]'
                          : 'bg-[#E6F4F0] text-[#14634F] border-[#A7F3D0]';
                  return (
                    <div
                      key={item.id}
                      className="px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FAF6F0]/60 transition-colors"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded-md border shrink-0 whitespace-nowrap ${badgeTone}`}
                        >
                          {urgencyLabel}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#162A47] truncate">
                            {item.title}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            <strong>{item.brandName}</strong> · {isStory ? 'IG Story 9:16' : item.channel} · {item.status}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenVisualStudio(item.id)}
                          className={`inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-bold rounded-lg transition-colors ${
                            !hasVisual
                              ? 'text-white bg-[#E87D1E] hover:bg-[#D26D14]'
                              : 'text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DB] border border-[#DDD4C7]'
                          }`}
                        >
                          <ImagePlus className="w-3 h-3" />
                          <span>{!hasVisual ? 'Isi Visual' : 'Visual Studio'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenMobileHandoff(item)}
                          className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-bold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg"
                        >
                          <QrCode className="w-3 h-3 text-[#5EEAD4]" />
                          <span>Buka di HP</span>
                        </button>
                        {canEdit && item.status !== 'Published' && (
                          <button
                            type="button"
                            onClick={() => onQuickMarkPublished(item)}
                            title="Tandai sudah tayang (Published)"
                            className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-bold text-[#14634F] bg-[#E6F4F0] hover:bg-[#D5ECE6] border border-[#1A7A62]/30 rounded-lg"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span className="hidden md:inline">Published</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[#E6F4F0]/55 border border-[#1A7A62]/20 flex flex-wrap items-center justify-between gap-2 text-xs text-[#14634F]">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#1A7A62]" />
                <span>
                  Belum ada jadwal mendesak hari ini. Cocok untuk langsung buat 1 paket <strong>Story Harian AI</strong> agar akun tetap aktif!
                </span>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onOpenQuickStoryForBrand(activeBrand.brandName)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-[11px] font-bold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg shrink-0"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Buat Story Harian AI</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
