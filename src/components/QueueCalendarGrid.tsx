import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Image as ImageIcon,
  Layers,
  MoveRight,
  Plus,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  buildScheduledWibInfo,
  extractScheduledTimeFromString,
  extractScheduledYmdDate,
  getBrandVisualIdentity,
  getWibDateParts,
  normalizeScheduledTime,
  type BrandBrain,
  type ContentQueueItem,
  type QueueStatus,
} from '../shared/marketingTypes';

export interface CalendarBrandOption {
  value: string;
  label: string;
}

interface QueueCalendarGridProps {
  items: ContentQueueItem[];
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  selectedId: string | null;
  canEdit?: boolean;
  brandFilter?: string;
  brandOptions?: CalendarBrandOption[];
  onBrandFilterChange?: (nextBrand: string) => void;
  onSelectItem: (itemId: string) => void;
  onRescheduleItem: (item: ContentQueueItem, newDateYmd: string) => void;
  onAddForDate: (dateYmd: string) => void;
  onMarkPublished?: (item: ContentQueueItem) => void;
}

type CalendarStatusFocus =
  | 'all'
  | 'live_focus'
  | 'scheduled'
  | 'published'
  | 'draft_wip'
  | 'overdue';

const WEEKDAY_LABELS = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
const WEEKDAY_FULL_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];
const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toYmd(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function extractScheduledYmd(scheduledFor?: string): string | null {
  const ymd = extractScheduledYmdDate(scheduledFor);
  return ymd || null;
}

function getItemScheduledTime(item: ContentQueueItem): string {
  const raw = item.scheduledTime || extractScheduledTimeFromString(item.scheduledFor);
  return raw ? normalizeScheduledTime(raw) : '09:00';
}

function isEffectivelyScheduled(item: ContentQueueItem): boolean {
  if (item.status === 'Published') return false;
  return item.status === 'Scheduled' || Boolean(item.autoPublishEnabled);
}

function isSafeThumbUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || /^data:image\//i.test(trimmed);
}

function isItemOverdue(item: ContentQueueItem, nowMs: number): boolean {
  if (!isEffectivelyScheduled(item)) return false;
  const info = buildScheduledWibInfo(item.scheduledFor, item.scheduledTime);
  if (!info) return false;
  return info.ms < nowMs;
}

function isDraftOrWip(item: ContentQueueItem): boolean {
  return item.status !== 'Published' && !isEffectivelyScheduled(item);
}

function formatReadableDateId(ymd: string): string {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return ymd;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return `${WEEKDAY_FULL_ID[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function statusCardStyle(item: ContentQueueItem, overdue: boolean): string {
  if (overdue) return 'border-[#DC2626]/55 bg-[#FEF2F2]';
  if (item.status === 'Published') return 'border-[#16A34A]/45 bg-[#ECFDF5]';
  if (isEffectivelyScheduled(item)) return 'border-[#2563EB]/45 bg-[#EFF6FF]';
  return 'border-[#E87D1E]/40 bg-[#FFF7ED]';
}

function statusPillStyle(item: ContentQueueItem, overdue: boolean): string {
  if (overdue) return 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]';
  if (item.status === 'Published') return 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';
  if (isEffectivelyScheduled(item)) return 'bg-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE]';
  if (item.status === 'Approved') return 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]';
  return 'bg-[#FFEDD5] text-[#C2410C] border-[#FED7AA]';
}

function statusDotColor(item: ContentQueueItem, overdue: boolean): string {
  if (overdue) return 'bg-[#DC2626]';
  if (item.status === 'Published') return 'bg-[#16A34A]';
  if (isEffectivelyScheduled(item)) return 'bg-[#2563EB]';
  return 'bg-[#E87D1E]';
}

function statusBadgeLabel(item: ContentQueueItem, overdue: boolean): string {
  if (overdue) return 'Lewat Jadwal';
  if (item.status === 'Published') return 'Published';
  if (isEffectivelyScheduled(item)) return 'Scheduled';
  return item.status;
}

function buildMonthCells(year: number, monthIndex: number): Array<{
  date: Date;
  ymd: string;
  inCurrentMonth: boolean;
  isSunday: boolean;
}> {
  const firstOfMonth = new Date(year, monthIndex, 1);
  // Sunday-first Indonesian wall calendar: MIN=0 .. SAB=6
  const startOffset = firstOfMonth.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: Array<{
    date: Date;
    ymd: string;
    inCurrentMonth: boolean;
    isSunday: boolean;
  }> = [];
  for (let i = 0; i < totalCells; i += 1) {
    const dayNum = i - startOffset + 1;
    const d = new Date(year, monthIndex, dayNum);
    cells.push({
      date: d,
      ymd: toYmd(d),
      inCurrentMonth: d.getMonth() === monthIndex,
      isSunday: d.getDay() === 0,
    });
  }
  return cells;
}

export function QueueCalendarGrid({
  items,
  brands,
  activeBrand,
  selectedId,
  canEdit = true,
  brandFilter,
  brandOptions,
  onBrandFilterChange,
  onSelectItem,
  onRescheduleItem,
  onAddForDate,
  onMarkPublished,
}: QueueCalendarGridProps) {
  const nowMs = useMemo(() => Date.now(), []);
  const todayWib = useMemo(() => getWibDateParts(nowMs), [nowMs]);
  const todayYmd = todayWib.ymd;

  const [viewYear, setViewYear] = useState(todayWib.year);
  const [viewMonth, setViewMonth] = useState(todayWib.monthIndex);
  const [focusedDateYmd, setFocusedDateYmd] = useState<string>(todayYmd);
  const [statusFocus, setStatusFocus] = useState<CalendarStatusFocus>('all');
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dragOverYmd, setDragOverYmd] = useState<string | null>(null);
  const [movingItemId, setMovingItemId] = useState<string | null>(null);

  const brandColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of brands) {
      const vis = getBrandVisualIdentity(b);
      map.set(b.brandName.toLowerCase(), vis.accentColor || vis.primaryColor);
    }
    return map;
  }, [brands]);

  const statusCounts = useMemo(() => {
    let scheduled = 0;
    let published = 0;
    let draftWip = 0;
    let overdue = 0;

    for (const item of items) {
      if (item.status === 'Published') {
        published += 1;
      } else if (isEffectivelyScheduled(item)) {
        scheduled += 1;
        if (isItemOverdue(item, nowMs)) overdue += 1;
      } else {
        draftWip += 1;
      }
    }

    return {
      all: items.length,
      liveFocus: scheduled + published,
      scheduled,
      published,
      draftWip,
      overdue,
    };
  }, [items, nowMs]);

  const visibleCalendarItems = useMemo(() => {
    if (statusFocus === 'all') return items;
    if (statusFocus === 'live_focus') {
      return items.filter((i) => i.status === 'Published' || isEffectivelyScheduled(i));
    }
    if (statusFocus === 'scheduled') {
      return items.filter((i) => isEffectivelyScheduled(i));
    }
    if (statusFocus === 'published') {
      return items.filter((i) => i.status === 'Published');
    }
    if (statusFocus === 'overdue') {
      return items.filter((i) => isItemOverdue(i, nowMs));
    }
    return items.filter((i) => isDraftOrWip(i));
  }, [items, statusFocus, nowMs]);

  const { itemsByDate, unscheduledItems } = useMemo(() => {
    const map = new Map<string, ContentQueueItem[]>();
    const unscheduled: ContentQueueItem[] = [];

    for (const item of visibleCalendarItems) {
      const ymd = extractScheduledYmd(item.scheduledFor);
      if (!ymd) {
        unscheduled.push(item);
        continue;
      }
      const list = map.get(ymd) ?? [];
      list.push(item);
      map.set(ymd, list);
    }

    for (const list of map.values()) {
      list.sort((a, b) =>
        getItemScheduledTime(a).localeCompare(getItemScheduledTime(b))
      );
    }

    return { itemsByDate: map, unscheduledItems: unscheduled };
  }, [visibleCalendarItems]);

  const monthCells = useMemo(() => buildMonthCells(viewYear, viewMonth), [viewYear, viewMonth]);

  const monthStats = useMemo(() => {
    const prefix = `${viewYear}-${pad2(viewMonth + 1)}-`;
    let scheduledCount = 0;
    let publishedCount = 0;
    let draftCount = 0;
    let overdueCount = 0;
    let filledDays = 0;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (const [ymd, list] of itemsByDate.entries()) {
      if (!ymd.startsWith(prefix)) continue;
      if (list.length > 0) filledDays += 1;
      for (const item of list) {
        if (item.status === 'Published') publishedCount += 1;
        else if (isEffectivelyScheduled(item)) {
          scheduledCount += 1;
          if (isItemOverdue(item, nowMs)) overdueCount += 1;
        } else {
          draftCount += 1;
        }
      }
    }

    return {
      totalInMonth: scheduledCount + publishedCount + draftCount,
      scheduledCount,
      publishedCount,
      draftCount,
      overdueCount,
      filledDays,
      emptyDays: Math.max(0, daysInMonth - filledDays),
    };
  }, [itemsByDate, viewYear, viewMonth, nowMs]);

  const otherMonthsSummary = useMemo(() => {
    const currentPrefix = `${viewYear}-${pad2(viewMonth + 1)}-`;
    const bucket = new Map<string, { year: number; month: number; count: number; firstYmd: string }>();
    for (const [ymd, list] of itemsByDate.entries()) {
      if (ymd.startsWith(currentPrefix) || list.length === 0) continue;
      const ym = ymd.slice(0, 7);
      const existing = bucket.get(ym);
      if (existing) {
        existing.count += list.length;
        if (ymd < existing.firstYmd) existing.firstYmd = ymd;
      } else {
        bucket.set(ym, {
          year: Number(ymd.slice(0, 4)),
          month: Number(ymd.slice(5, 7)) - 1,
          count: list.length,
          firstYmd: ymd,
        });
      }
    }
    return Array.from(bucket.values()).sort((a, b) => a.firstYmd.localeCompare(b.firstYmd));
  }, [itemsByDate, viewYear, viewMonth]);

  const movingItem = movingItemId ? items.find((i) => i.id === movingItemId) ?? null : null;
  const focusedDayItems = itemsByDate.get(focusedDateYmd) ?? [];

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function goToday() {
    const freshWib = getWibDateParts();
    setViewYear(freshWib.year);
    setViewMonth(freshWib.monthIndex);
    setFocusedDateYmd(freshWib.ymd);
  }

  function handleDropOnDate(targetYmd: string) {
    setDragOverYmd(null);
    if (!canEdit || !draggingItemId) return;
    const item = items.find((i) => i.id === draggingItemId);
    setDraggingItemId(null);
    if (!item) return;
    if (extractScheduledYmd(item.scheduledFor) === targetYmd) return;
    onRescheduleItem(item, targetYmd);
    setFocusedDateYmd(targetYmd);
  }

  function handleConfirmMoveToDate(targetYmd: string) {
    if (!canEdit || !movingItem) return;
    onRescheduleItem(movingItem, targetYmd);
    setMovingItemId(null);
    setFocusedDateYmd(targetYmd);
  }

  return (
    <div className="bg-white">
      {/* Monitoring Focus Legend + Client Filter Header */}
      <div className="px-3.5 sm:px-6 py-3.5 bg-[#FAF6F0]/70 border-b border-[#E6DFD5] space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          {/* Interactive Status Filter Legend */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFocus('all')}
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                statusFocus === 'all'
                  ? 'bg-[#162A47] text-white border-[#162A47]'
                  : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
              }`}
            >
              <span>Semua</span>
              <span className="font-mono text-[11px] opacity-80">{statusCounts.all}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFocus((prev) => (prev === 'live_focus' ? 'all' : 'live_focus'))
              }
              title="Tampilkan khusus konten Scheduled & Published saja"
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                statusFocus === 'live_focus'
                  ? 'bg-[#162A47] text-white border-[#162A47]'
                  : 'bg-white text-[#162A47] border-[#DDD4C7] hover:bg-[#FAF6F0]'
              }`}
            >
              <span className="inline-flex items-center -space-x-0.5" aria-hidden="true">
                <span className="w-2 h-2 rounded-full bg-[#2563EB] ring-1 ring-white" />
                <span className="w-2 h-2 rounded-full bg-[#16A34A] ring-1 ring-white" />
              </span>
              <span>Fokus Tayang</span>
              <span className="font-mono text-[11px] opacity-80">{statusCounts.liveFocus}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFocus((prev) => (prev === 'scheduled' ? 'all' : 'scheduled'))
              }
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                statusFocus === 'scheduled'
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white text-[#1D4ED8] border-[#BFDBFE] hover:bg-[#EFF6FF]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  statusFocus === 'scheduled' ? 'bg-white' : 'bg-[#2563EB]'
                }`}
              />
              <span>Scheduled</span>
              <span className="font-mono text-[11px] opacity-85">{statusCounts.scheduled}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFocus((prev) => (prev === 'published' ? 'all' : 'published'))
              }
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                statusFocus === 'published'
                  ? 'bg-[#16A34A] text-white border-[#16A34A]'
                  : 'bg-white text-[#15803D] border-[#BBF7D0] hover:bg-[#ECFDF5]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  statusFocus === 'published' ? 'bg-white' : 'bg-[#16A34A]'
                }`}
              />
              <span>Published</span>
              <span className="font-mono text-[11px] opacity-85">{statusCounts.published}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFocus((prev) => (prev === 'draft_wip' ? 'all' : 'draft_wip'))
              }
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                statusFocus === 'draft_wip'
                  ? 'bg-[#E87D1E] text-white border-[#E87D1E]'
                  : 'bg-white text-[#C2410C] border-[#FED7AA] hover:bg-[#FFF7ED]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  statusFocus === 'draft_wip' ? 'bg-white' : 'bg-[#E87D1E]'
                }`}
              />
              <span>Draft/Proses</span>
              <span className="font-mono text-[11px] opacity-85">{statusCounts.draftWip}</span>
            </button>

            {statusCounts.overdue > 0 && (
              <button
                type="button"
                onClick={() =>
                  setStatusFocus((prev) => (prev === 'overdue' ? 'all' : 'overdue'))
                }
                title="Konten Scheduled yang sudah melewati jadwal tayang namun belum Published"
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  statusFocus === 'overdue'
                    ? 'bg-[#DC2626] text-white border-[#DC2626]'
                    : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] hover:bg-[#FEE2E2]'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Lewat Jadwal</span>
                <span className="font-mono text-[11px] font-bold">{statusCounts.overdue}</span>
              </button>
            )}
          </div>

          {/* Inline Client Filter Dropdown */}
          {brandOptions && brandOptions.length > 0 && onBrandFilterChange && (
            <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
              <label
                htmlFor="calendar-client-filter"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] whitespace-nowrap"
              >
                <Filter className="w-3.5 h-3.5 text-[#64748B]" />
                <span>Filter Klien:</span>
              </label>
              <select
                id="calendar-client-filter"
                value={brandFilter ?? 'All'}
                onChange={(e) => onBrandFilterChange(e.target.value)}
                className="flex-1 md:flex-initial min-w-[170px] h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none cursor-pointer"
              >
                {brandOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Month Navigation & Live Monthly Density Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-[#E6DFD5]">
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <div className="inline-flex items-center border border-[#DDD4C7] rounded-lg overflow-hidden bg-white">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Bulan sebelumnya"
                className="h-8 w-8 flex items-center justify-center text-[#162A47] hover:bg-[#FAF6F0] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="px-3 text-xs font-bold text-[#162A47] min-w-[132px] text-center">
                {MONTH_NAMES_ID[viewMonth]} {viewYear}
              </div>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Bulan berikutnya"
                className="h-8 w-8 flex items-center justify-center text-[#162A47] hover:bg-[#FAF6F0] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={goToday}
              className="h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Hari Ini
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#64748B]">
            <span>
              <strong className="text-[#2563EB]">{monthStats.scheduledCount}</strong> scheduled
            </span>
            <span>·</span>
            <span>
              <strong className="text-[#16A34A]">{monthStats.publishedCount}</strong> published
            </span>
            {monthStats.draftCount > 0 && (
              <>
                <span>·</span>
                <span>
                  <strong className="text-[#E87D1E]">{monthStats.draftCount}</strong> draft
                </span>
              </>
            )}
            <span>·</span>
            <span>
              <strong className="text-[#162A47]">{monthStats.emptyDays}</strong> hari kosong
            </span>
            {monthStats.overdueCount > 0 && (
              <>
                <span>·</span>
                <span className="text-[#DC2626] font-bold">
                  {monthStats.overdueCount} lewat jadwal
                </span>
              </>
            )}
          </div>
        </div>

        {/* Quick-Jump Banner when matching scheduled items exist in another month */}
        {otherMonthsSummary.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E6DFD5]/80 text-[11px] text-[#475569]">
            <span className="font-semibold">Jadwal di bulan lain:</span>
            {otherMonthsSummary.map((bm) => (
              <button
                key={`${bm.year}-${bm.month}`}
                type="button"
                onClick={() => {
                  setViewYear(bm.year);
                  setViewMonth(bm.month);
                  setFocusedDateYmd(bm.firstYmd);
                }}
                className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold cursor-pointer transition-colors"
              >
                <span>
                  {MONTH_NAMES_ID[bm.month]} {bm.year}
                </span>
                <span className="font-mono">({bm.count})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Active Move Mode Banner (works cleanly on Mobile, Tablet & Desktop) */}
      {movingItem && (
        <div className="px-4 sm:px-6 py-3 bg-[#FFF7ED] border-b border-[#F59E3F]/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#9A3412]">
            <MoveRight className="w-4 h-4 shrink-0" />
            <span>
              Mode Pindah Jadwal: klik tanggal tujuan di kalender untuk memindahkan{' '}
              <strong className="text-[#162A47]">"{movingItem.title}"</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMovingItemId(null)}
            className="h-7 px-2.5 text-xs font-semibold text-[#9A3412] bg-white border border-[#FED7AA] hover:bg-[#FFEDD5] rounded-md cursor-pointer"
          >
            Batal Pindah
          </button>
        </div>
      )}

      {/* Desktop 7-Column Calendar Grid */}
      <div className="hidden lg:block p-4 bg-[#FAF6F0]/40">
        <div className="grid grid-cols-7 border-t border-l border-[#E6DFD5] rounded-xl overflow-hidden bg-white">
          {WEEKDAY_LABELS.map((day, idx) => (
            <div
              key={day}
              className={`px-3 py-2 text-[11px] font-bold uppercase tracking-wider bg-[#FAF6F0] border-r border-b border-[#E6DFD5] ${
                idx === 0 ? 'text-[#DC2626]' : 'text-[#64748B]'
              }`}
            >
              {day}
            </div>
          ))}

          {monthCells.map((cell) => {
            const dayItems = itemsByDate.get(cell.ymd) ?? [];
            const isToday = cell.ymd === todayYmd;
            const isDragTarget = dragOverYmd === cell.ymd;
            const isMoveMode = Boolean(movingItem);

            return (
              <div
                key={cell.ymd}
                onDragOver={(e) => {
                  if (!canEdit) return;
                  e.preventDefault();
                  if (dragOverYmd !== cell.ymd) setDragOverYmd(cell.ymd);
                }}
                onDragLeave={() => {
                  if (dragOverYmd === cell.ymd) setDragOverYmd(null);
                }}
                onDrop={(e) => {
                  if (!canEdit) return;
                  e.preventDefault();
                  handleDropOnDate(cell.ymd);
                }}
                onClick={() => {
                  if (isMoveMode) {
                    handleConfirmMoveToDate(cell.ymd);
                  } else {
                    setFocusedDateYmd(cell.ymd);
                  }
                }}
                className={`group min-h-[128px] p-2 border-r border-b border-[#E6DFD5] flex flex-col gap-1.5 transition-colors ${
                  !cell.inCurrentMonth ? 'bg-[#FAF6F0]/60 opacity-60' : 'bg-white'
                } ${isDragTarget ? 'bg-[#FFF5EA] ring-2 ring-inset ring-[#E87D1E]' : ''} ${
                  isMoveMode ? 'cursor-pointer hover:bg-[#FFF7ED]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 text-xs font-mono font-bold rounded-md tabular-nums ${
                        isToday
                          ? 'bg-[#E87D1E] text-white'
                          : !cell.inCurrentMonth
                            ? 'text-[#94A3B8]'
                            : cell.isSunday
                              ? 'text-[#DC2626]'
                              : 'text-[#162A47]'
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>
                    {isToday && (
                      <span className="text-[10px] font-bold text-[#C65F0E] uppercase tracking-wide">
                        Hari Ini
                      </span>
                    )}
                    {!isToday && dayItems.length > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-[#FAF6F0] text-[#475569] border border-[#E6DFD5]">
                        {dayItems.length}
                      </span>
                    )}
                  </div>

                  {canEdit && !isMoveMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddForDate(cell.ymd);
                      }}
                      title={`Tambah konten ${activeBrand.brandName} di tanggal ${cell.ymd}`}
                      aria-label={`Tambah konten ${activeBrand.brandName} di tanggal ${cell.ymd}`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-6 h-6 rounded-md bg-[#FAF6F0] hover:bg-[#162A47] text-[#64748B] hover:text-white flex items-center justify-center transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex-1 space-y-1.5">
                  {dayItems.map((item) => {
                    const isSelected = selectedId === item.id;
                    const overdue = isItemOverdue(item, nowMs);
                    const brandColor =
                      brandColorMap.get(item.brandName.toLowerCase()) ?? '#162A47';
                    const hasCarousel = Boolean(item.carouselImageUrls?.length);
                    return (
                      <div
                        key={item.id}
                        draggable={canEdit}
                        onDragStart={(e) => {
                          if (!canEdit) return;
                          e.stopPropagation();
                          setDraggingItemId(item.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggingItemId(null);
                          setDragOverYmd(null);
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isMoveMode) {
                            handleConfirmMoveToDate(cell.ymd);
                            return;
                          }
                          onSelectItem(item.id);
                        }}
                        title={`${item.brandName} · ${item.channel} · ${overdue ? 'Lewat Jadwal' : item.status}\n${item.title}${canEdit ? '\n(Tarik ke tanggal lain untuk menjadwal ulang)' : ''}`}
                        className={`w-full text-left px-2 py-1.5 rounded-lg border text-[11px] ${
                          canEdit ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                        } transition-all ${statusCardStyle(item, overdue)} ${
                          isSelected
                            ? 'ring-2 ring-[#162A47] shadow-xs'
                            : 'hover:border-[#162A47]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] mb-0.5">
                          <span className="inline-flex items-center gap-1 min-w-0 font-semibold text-[#162A47] truncate">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: brandColor }}
                            />
                            <span className="truncate">{item.brandName}</span>
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[#64748B] shrink-0">
                            {item.autoPublishEnabled && item.status !== 'Published' && (
                              <Zap
                                className="w-2.5 h-2.5 text-[#2563EB] shrink-0"
                                aria-label="Auto-Publish aktif"
                              />
                            )}
                            <span>{getItemScheduledTime(item)}</span>
                          </span>
                        </div>
                        <div className="font-semibold text-[#162A47] line-clamp-1 leading-snug">
                          {item.title}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-1 text-[10px]">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-semibold truncate ${statusPillStyle(
                              item,
                              overdue
                            )}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDotColor(
                                item,
                                overdue
                              )}`}
                            />
                            <span className="truncate">
                              {statusBadgeLabel(item, overdue)}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#64748B] shrink-0">
                            {hasCarousel ? (
                              <Layers className="w-2.5 h-2.5 text-[#1A7A62]" />
                            ) : item.imageUrl ? (
                              <ImageIcon className="w-2.5 h-2.5 text-[#1A7A62]" />
                            ) : null}
                            {canEdit && onMarkPublished && item.status !== 'Published' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMarkPublished(item);
                                }}
                                title="Tandai Published"
                                aria-label="Tandai Published"
                                className="hover:text-[#16A34A] cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                              </button>
                            )}
                            {canEdit && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMovingItemId(item.id);
                                }}
                                title="Pindah tanggal"
                                aria-label="Pindah tanggal"
                                className="hover:text-[#E87D1E] cursor-pointer"
                              >
                                <MoveRight className="w-3 h-3" />
                              </button>
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-2.5 text-[11px] text-[#64748B]">
          Tip: Tarik (drag &amp; drop) kartu konten ke tanggal lain untuk pindah jadwal otomatis, klik centang untuk <strong>Tandai Published</strong>, atau klik ikon <strong>+</strong> di tanggal kosong untuk menambah slot baru.
        </p>
      </div>

      {/* Mobile & Tablet Spacious Wall-Calendar Grid + Rich Daily Agenda */}
      <div className="lg:hidden p-3 sm:p-4 space-y-4">
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAY_LABELS.map((day, idx) => (
            <div
              key={day}
              className={`text-[11px] font-bold uppercase tracking-wide py-1 ${
                idx === 0 ? 'text-[#DC2626]' : 'text-[#64748B]'
              }`}
            >
              {day}
            </div>
          ))}

          {monthCells.map((cell) => {
            const dayItems = itemsByDate.get(cell.ymd) ?? [];
            const count = dayItems.length;
            const isToday = cell.ymd === todayYmd;
            const isFocused = cell.ymd === focusedDateYmd;
            const hasOverdue = dayItems.some((it) => isItemOverdue(it, nowMs));

            return (
              <button
                key={cell.ymd}
                type="button"
                onClick={() => {
                  if (movingItem) {
                    handleConfirmMoveToDate(cell.ymd);
                  } else {
                    setFocusedDateYmd(cell.ymd);
                  }
                }}
                className={`min-h-[68px] p-1.5 rounded-xl border flex flex-col justify-between text-left transition-all cursor-pointer ${
                  isFocused
                    ? 'bg-[#162A47] text-white border-[#162A47] shadow-sm'
                    : isToday
                      ? 'bg-[#FFF7ED] text-[#162A47] border-[#E87D1E]'
                      : hasOverdue && cell.inCurrentMonth
                        ? 'bg-[#FEF2F2]/70 text-[#162A47] border-[#FCA5A5]'
                        : cell.inCurrentMonth
                          ? 'bg-white text-[#162A47] border-[#E6DFD5] hover:border-[#162A47]/40'
                          : 'bg-[#FAF6F0]/50 text-[#94A3B8] border-transparent opacity-55'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-0.5">
                  <span
                    className={`text-xs font-mono font-bold tabular-nums leading-none ${
                      isFocused
                        ? 'text-white'
                        : isToday
                          ? 'text-[#C65F0E]'
                          : !cell.inCurrentMonth
                            ? 'text-[#94A3B8]'
                            : cell.isSunday
                              ? 'text-[#DC2626]'
                              : 'text-[#162A47]'
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                  {count > 0 && (
                    <span
                      className={`min-w-[18px] h-[18px] px-1 inline-flex items-center justify-center rounded-full text-[10px] font-mono font-bold leading-none ${
                        isFocused
                          ? 'bg-[#E87D1E] text-white'
                          : hasOverdue
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-[#162A47]/10 text-[#162A47]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </div>

                {/* Per-Status Colored Dots directly visible inside mobile date cell */}
                <div className="w-full flex flex-wrap items-center gap-1 pt-1">
                  {dayItems.slice(0, 4).map((item) => {
                    const overdue = isItemOverdue(item, nowMs);
                    return (
                      <span
                        key={item.id}
                        className={`w-2 h-2 rounded-full shrink-0 ${statusDotColor(
                          item,
                          overdue
                        )} ${isFocused ? 'ring-1 ring-white/80' : ''}`}
                      />
                    );
                  })}
                  {count > 4 && (
                    <span
                      className={`text-[9px] font-mono font-bold leading-none ${
                        isFocused ? 'text-white/85' : 'text-[#64748B]'
                      }`}
                    >
                      +{count - 4}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Rich Selected Day Agenda Card */}
        <div className="bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CalendarDays className="w-4 h-4 text-[#E87D1E] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#162A47] truncate">
                  {formatReadableDateId(focusedDateYmd)}
                </div>
                <div className="text-[11px] text-[#64748B]">
                  {focusedDayItems.length === 0
                    ? 'Slot masih kosong'
                    : `${focusedDayItems.length} konten di tanggal ini`}
                </div>
              </div>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => onAddForDate(focusedDateYmd)}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-[11px] font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Slot</span>
              </button>
            )}
          </div>

          {focusedDayItems.length === 0 ? (
            <p className="text-xs text-[#64748B] py-1">
              Belum ada konten pada tanggal ini. Ketuk <strong>Tambah Slot</strong> untuk langsung mengisi jadwal baru.
            </p>
          ) : (
            <div className="space-y-2.5">
              {focusedDayItems.map((item) => {
                const overdue = isItemOverdue(item, nowMs);
                const brandColor =
                  brandColorMap.get(item.brandName.toLowerCase()) ?? '#162A47';
                const hasThumb = isSafeThumbUrl(item.imageUrl);
                return (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-xl border bg-white space-y-2 ${
                      selectedId === item.id
                        ? 'border-[#162A47] ring-1 ring-[#162A47]'
                        : overdue
                          ? 'border-[#FCA5A5]'
                          : 'border-[#E6DFD5]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {hasThumb ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-12 h-14 rounded-lg object-cover border border-[#E6DFD5] shrink-0 bg-[#FAF6F0]"
                        />
                      ) : (
                        <div className="w-12 h-14 rounded-lg border border-dashed border-[#DDD4C7] bg-[#FAF6F0] flex items-center justify-center text-[#94A3B8] shrink-0">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#162A47] truncate">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: brandColor }}
                            />
                            <span className="truncate">
                              {item.brandName} · {item.channel}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[#64748B] shrink-0">
                            {item.autoPublishEnabled && item.status !== 'Published' ? (
                              <Zap className="w-3 h-3 text-[#2563EB]" aria-label="Auto-Publish aktif" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            {getItemScheduledTime(item)}
                          </span>
                        </div>

                        <div className="text-xs font-semibold text-[#162A47] line-clamp-2 leading-snug">
                          {item.title}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${statusPillStyle(
                              item,
                              overdue
                            )}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${statusDotColor(
                                item,
                                overdue
                              )}`}
                            />
                            <span>{statusBadgeLabel(item, overdue)}</span>
                          </span>
                          {item.autoPublishEnabled && item.status !== 'Published' && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#DBEAFE] text-[#1D4ED8] text-[10px] font-semibold">
                              <Zap className="w-2.5 h-2.5" />
                              Auto-Publish
                            </span>
                          )}
                          {Boolean(item.carouselImageUrls?.length) && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EEF7F4] text-[#1A7A62] text-[10px] font-semibold">
                              <Layers className="w-2.5 h-2.5" />
                              {item.carouselImageUrls?.length} Slide
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-[#F0EAE0]">
                      {canEdit && onMarkPublished && item.status !== 'Published' && (
                        <button
                          type="button"
                          onClick={() => onMarkPublished(item)}
                          className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-2.5 text-[11px] font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Tandai Published</span>
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => setMovingItemId(item.id)}
                          className="inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg cursor-pointer"
                        >
                          <MoveRight className="w-3.5 h-3.5 shrink-0" />
                          <span>Pindah Tanggal</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectItem(item.id)}
                        className={`${
                          canEdit ? '' : 'col-span-2'
                        } inline-flex items-center justify-center h-8 sm:h-7 px-3 text-[11px] font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg cursor-pointer`}
                      >
                        Edit Konten
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Unscheduled Items Tray */}
      {unscheduledItems.length > 0 && (
        <div className="px-4 sm:px-6 py-4 bg-[#FAF6F0] border-t border-[#E6DFD5] space-y-2.5">
          <div className="text-xs font-bold text-[#162A47]">
            Konten Belum Memiliki Tanggal Tayang ({unscheduledItems.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {unscheduledItems.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E6DFD5] rounded-lg px-3 py-2 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onSelectItem(item.id)}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-[11px] font-semibold text-[#64748B] truncate">
                    {item.brandName} · {item.channel}
                  </div>
                  <div className="text-xs font-semibold text-[#162A47] truncate">
                    {item.title}
                  </div>
                </button>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onRescheduleItem(item, todayYmd)}
                    className="h-7 px-2.5 text-[11px] font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Jadwalkan Hari Ini
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
