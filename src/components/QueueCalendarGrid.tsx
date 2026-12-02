import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Image as ImageIcon,
  Layers,
  MoveRight,
  Plus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  getBrandVisualIdentity,
  type BrandBrain,
  type ContentQueueItem,
  type QueueStatus,
} from '../shared/marketingTypes';

interface QueueCalendarGridProps {
  items: ContentQueueItem[];
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  selectedId: string | null;
  onSelectItem: (itemId: string) => void;
  onRescheduleItem: (item: ContentQueueItem, newDateYmd: string) => void;
  onAddForDate: (dateYmd: string) => void;
}

const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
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
  if (!scheduledFor) return null;
  const match = scheduledFor.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

function extractScheduledTime(scheduledFor?: string): string {
  if (!scheduledFor) return '10:00';
  const match = scheduledFor.trim().match(/T(\d{2}:\d{2})/);
  return match ? match[1] : '10:00';
}

function statusAccentBar(status: QueueStatus): string {
  if (status === 'Published') return 'border-[#1A7A62]/45 bg-[#EEF7F4]';
  if (status === 'Scheduled') return 'border-[#162A47]/35 bg-[#F1F5F9]';
  if (status === 'Approved') return 'border-[#0F766E]/40 bg-[#F0FDFA]';
  if (status === 'In Production') return 'border-[#D97706]/45 bg-[#FFFBEB]';
  return 'border-[#E87D1E]/40 bg-[#FFF7ED]';
}

function statusLabelColor(status: QueueStatus): string {
  if (status === 'Published') return 'text-[#14634F]';
  if (status === 'Scheduled') return 'text-[#162A47]';
  if (status === 'Approved') return 'text-[#0F766E]';
  if (status === 'In Production') return 'text-[#B45309]';
  return 'text-[#C65F0E]';
}

function buildMonthCells(year: number, monthIndex: number): Array<{
  date: Date;
  ymd: string;
  inCurrentMonth: boolean;
}> {
  const firstOfMonth = new Date(year, monthIndex, 1);
  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: Array<{ date: Date; ymd: string; inCurrentMonth: boolean }> = [];
  for (let i = 0; i < totalCells; i += 1) {
    const dayNum = i - startOffset + 1;
    const d = new Date(year, monthIndex, dayNum);
    cells.push({
      date: d,
      ymd: toYmd(d),
      inCurrentMonth: d.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function QueueCalendarGrid({
  items,
  brands,
  activeBrand,
  selectedId,
  onSelectItem,
  onRescheduleItem,
  onAddForDate,
}: QueueCalendarGridProps) {
  const today = useMemo(() => new Date(), []);
  const todayYmd = useMemo(() => toYmd(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [focusedDateYmd, setFocusedDateYmd] = useState<string>(todayYmd);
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

  const { itemsByDate, unscheduledItems } = useMemo(() => {
    const map = new Map<string, ContentQueueItem[]>();
    const unscheduled: ContentQueueItem[] = [];

    for (const item of items) {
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
      list.sort((a, b) => extractScheduledTime(a.scheduledFor).localeCompare(extractScheduledTime(b.scheduledFor)));
    }

    return { itemsByDate: map, unscheduledItems: unscheduled };
  }, [items]);

  const monthCells = useMemo(() => buildMonthCells(viewYear, viewMonth), [viewYear, viewMonth]);

  const monthStats = useMemo(() => {
    const prefix = `${viewYear}-${pad2(viewMonth + 1)}-`;
    let totalItems = 0;
    let filledDays = 0;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (const [ymd, list] of itemsByDate.entries()) {
      if (ymd.startsWith(prefix)) {
        totalItems += list.length;
        if (list.length > 0) filledDays += 1;
      }
    }

    return {
      totalItems,
      filledDays,
      emptyDays: Math.max(0, daysInMonth - filledDays),
    };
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
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setFocusedDateYmd(todayYmd);
  }

  function handleDropOnDate(targetYmd: string) {
    setDragOverYmd(null);
    if (!draggingItemId) return;
    const item = items.find((i) => i.id === draggingItemId);
    setDraggingItemId(null);
    if (!item) return;
    if (extractScheduledYmd(item.scheduledFor) === targetYmd) return;
    onRescheduleItem(item, targetYmd);
    setFocusedDateYmd(targetYmd);
  }

  function handleConfirmMoveToDate(targetYmd: string) {
    if (!movingItem) return;
    onRescheduleItem(movingItem, targetYmd);
    setMovingItemId(null);
    setFocusedDateYmd(targetYmd);
  }

  return (
    <div className="bg-white">
      {/* Month Control & Live Density Strip */}
      <div className="px-6 py-4 bg-white border-b border-[#E6DFD5] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center border border-[#DDD4C7] rounded-lg overflow-hidden bg-[#FAF6F0]">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Bulan sebelumnya"
              className="h-8 w-8 flex items-center justify-center text-[#162A47] hover:bg-[#EFE7DC] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-3.5 text-xs font-bold text-[#162A47] min-w-[140px] text-center">
              {MONTH_NAMES_ID[viewMonth]} {viewYear}
            </div>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Bulan berikutnya"
              className="h-8 w-8 flex items-center justify-center text-[#162A47] hover:bg-[#EFE7DC] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={goToday}
            className="h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors"
          >
            Hari Ini
          </button>

          <span className="text-xs text-[#64748B] font-mono tabular-nums">
            <strong className="text-[#162A47]">{monthStats.totalItems}</strong> konten ·{' '}
            <strong className="text-[#1A7A62]">{monthStats.filledDays}</strong> hari terisi ·{' '}
            <strong className="text-[#C65F0E]">{monthStats.emptyDays}</strong> hari kosong
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#64748B]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#E87D1E]" /> Draft
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#D97706]" /> In Production
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#0F766E]" /> Approved
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#162A47]" /> Scheduled
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#1A7A62]" /> Published
          </span>
        </div>
      </div>

      {/* Active Move Mode Banner (works cleanly on Mobile, Tablet & Desktop) */}
      {movingItem && (
        <div className="px-6 py-3 bg-[#FFF7ED] border-b border-[#F59E3F]/50 flex flex-wrap items-center justify-between gap-2 text-xs">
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
            className="h-7 px-2.5 text-xs font-semibold text-[#9A3412] bg-white border border-[#FED7AA] hover:bg-[#FFEDD5] rounded-md"
          >
            Batal Pindah
          </button>
        </div>
      )}

      {/* Desktop 7-Column Calendar Grid */}
      <div className="hidden lg:block p-4 bg-[#FAF6F0]/40">
        <div className="grid grid-cols-7 border-t border-l border-[#E6DFD5] rounded-xl overflow-hidden bg-white">
          {WEEKDAY_LABELS.map((day) => (
            <div
              key={day}
              className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B] bg-[#FAF6F0] border-r border-b border-[#E6DFD5]"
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
                  e.preventDefault();
                  if (dragOverYmd !== cell.ymd) setDragOverYmd(cell.ymd);
                }}
                onDragLeave={() => {
                  if (dragOverYmd === cell.ymd) setDragOverYmd(null);
                }}
                onDrop={(e) => {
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
                className={`group min-h-[126px] p-2 border-r border-b border-[#E6DFD5] flex flex-col gap-1.5 transition-colors ${
                  !cell.inCurrentMonth ? 'bg-[#FAF6F0]/60 opacity-65' : 'bg-white'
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
                          : cell.inCurrentMonth
                            ? 'text-[#162A47]'
                            : 'text-[#94A3B8]'
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>
                    {isToday && (
                      <span className="text-[10px] font-bold text-[#C65F0E] uppercase tracking-wide">
                        Hari Ini
                      </span>
                    )}
                  </div>

                  {!isMoveMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddForDate(cell.ymd);
                      }}
                      title={`Tambah konten ${activeBrand.brandName} di tanggal ${cell.ymd}`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-6 h-6 rounded-md bg-[#FAF6F0] hover:bg-[#162A47] text-[#64748B] hover:text-white flex items-center justify-center transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex-1 space-y-1">
                  {dayItems.map((item) => {
                    const isSelected = selectedId === item.id;
                    const brandColor =
                      brandColorMap.get(item.brandName.toLowerCase()) ?? '#162A47';
                    const hasCarousel = Boolean(item.carouselImageUrls?.length);
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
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
                        title={`${item.brandName} · ${item.channel} · ${item.status}\n${item.title}\n(Tarik ke tanggal lain untuk menjadwal ulang)`}
                        className={`w-full text-left px-2 py-1.5 rounded-lg border text-[11px] cursor-grab active:cursor-grabbing transition-all ${statusAccentBar(
                          item.status
                        )} ${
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
                          <span className="font-mono tabular-nums text-[#64748B] shrink-0">
                            {extractScheduledTime(item.scheduledFor)}
                          </span>
                        </div>
                        <div className="font-semibold text-[#162A47] line-clamp-1 leading-snug">
                          {item.title}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px]">
                          <span className={`font-semibold truncate ${statusLabelColor(item.status)}`}>
                            {item.channel} · {item.status}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#64748B] shrink-0">
                            {hasCarousel ? (
                              <Layers className="w-2.5 h-2.5 text-[#1A7A62]" />
                            ) : item.imageUrl ? (
                              <ImageIcon className="w-2.5 h-2.5 text-[#1A7A62]" />
                            ) : null}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMovingItemId(item.id);
                              }}
                              title="Pindah tanggal"
                              className="hover:text-[#E87D1E]"
                            >
                              <MoveRight className="w-3 h-3" />
                            </button>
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
          Tip: Tarik (drag &amp; drop) kartu konten ke tanggal lain untuk pindah jadwal otomatis, atau klik ikon <strong>+</strong> di tanggal kosong untuk menambah slot baru.
        </p>
      </div>

      {/* Mobile & Tablet Compact Calendar + Selected Day Agenda */}
      <div className="lg:hidden p-4 space-y-4">
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAY_LABELS.map((day) => (
            <div key={day} className="text-[10px] font-bold uppercase text-[#64748B] py-1">
              {day}
            </div>
          ))}
          {monthCells.map((cell) => {
            const count = (itemsByDate.get(cell.ymd) ?? []).length;
            const isToday = cell.ymd === todayYmd;
            const isFocused = cell.ymd === focusedDateYmd;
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
                className={`h-11 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isFocused
                    ? 'bg-[#162A47] text-white border-[#162A47]'
                    : isToday
                      ? 'bg-[#FFF5EA] text-[#C65F0E] border-[#E87D1E]/60'
                      : cell.inCurrentMonth
                        ? 'bg-white text-[#162A47] border-[#E6DFD5]'
                        : 'bg-[#FAF6F0]/60 text-[#94A3B8] border-transparent'
                }`}
              >
                <span className="text-xs font-mono font-bold tabular-nums">
                  {cell.date.getDate()}
                </span>
                {count > 0 && (
                  <span
                    className={`text-[9px] font-mono font-bold px-1 rounded ${
                      isFocused ? 'bg-[#E87D1E] text-white' : 'bg-[#EEF7F4] text-[#1A7A62]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#162A47]">
              <CalendarDays className="w-4 h-4 text-[#E87D1E]" />
              <span>Jadwal {focusedDateYmd}</span>
            </div>
            <button
              type="button"
              onClick={() => onAddForDate(focusedDateYmd)}
              className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Slot</span>
            </button>
          </div>

          {focusedDayItems.length === 0 ? (
            <p className="text-xs text-[#64748B] py-2">
              Belum ada konten terjadwal pada tanggal ini. Klik <strong>Tambah Slot</strong> untuk mengisi celah jadwal.
            </p>
          ) : (
            <div className="space-y-2">
              {focusedDayItems.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-lg border bg-white space-y-1.5 ${
                    selectedId === item.id ? 'border-[#162A47] ring-1 ring-[#162A47]' : 'border-[#E6DFD5]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#162A47]">
                      {item.brandName} · {item.channel}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#64748B]">
                      <Clock className="w-3 h-3" />
                      {extractScheduledTime(item.scheduledFor)}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#162A47]">{item.title}</div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className={`text-[11px] font-bold ${statusLabelColor(item.status)}`}>
                      {item.status}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setMovingItemId(item.id)}
                        className="h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-md"
                      >
                        Pindah Tanggal
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectItem(item.id)}
                        className="h-7 px-2.5 text-[11px] font-semibold text-white bg-[#162A47] rounded-md"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Unscheduled Items Tray */}
      {unscheduledItems.length > 0 && (
        <div className="px-6 py-4 bg-[#FAF6F0] border-t border-[#E6DFD5] space-y-2.5">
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
                  className="text-left min-w-0 flex-1"
                >
                  <div className="text-[11px] font-semibold text-[#64748B] truncate">
                    {item.brandName} · {item.channel}
                  </div>
                  <div className="text-xs font-semibold text-[#162A47] truncate">
                    {item.title}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onRescheduleItem(item, todayYmd)}
                  className="h-7 px-2.5 text-[11px] font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap shrink-0"
                >
                  Jadwalkan Hari Ini
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
