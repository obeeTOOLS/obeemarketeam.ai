import { CalendarClock, Check, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  INSTAGRAM_PRIME_TIMES,
  normalizeScheduledTime,
  type ContentQueueItem,
} from '../shared/marketingTypes';

export type AutoScheduleCadence = 'daily' | 'every_2_days' | 'mon_wed_fri' | 'weekdays';
export type AutoScheduleTimeMode = 'channel_smart' | 'fixed';

interface BulkAutoScheduleModalProps {
  items: ContentQueueItem[];
  onApply: (updatedItems: ContentQueueItem[]) => void;
  onClose: () => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getTomorrowYmd(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function addDaysYmd(baseYmd: string, offsetDays: number): string {
  const [y, m, d] = baseYmd.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + offsetDays);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function getDayOfWeek(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).getDay(); // 0=Sun..6=Sat
}

function generateCadenceDates(
  startYmd: string,
  count: number,
  cadence: AutoScheduleCadence
): string[] {
  const dates: string[] = [];
  if (count <= 0) return dates;

  if (cadence === 'daily') {
    for (let i = 0; i < count; i += 1) {
      dates.push(addDaysYmd(startYmd, i));
    }
    return dates;
  }

  if (cadence === 'every_2_days') {
    for (let i = 0; i < count; i += 1) {
      dates.push(addDaysYmd(startYmd, i * 2));
    }
    return dates;
  }

  let offset = 0;
  while (dates.length < count && offset < count * 7 + 14) {
    const candidate = addDaysYmd(startYmd, offset);
    const dow = getDayOfWeek(candidate);
    const match =
      cadence === 'weekdays'
        ? dow >= 1 && dow <= 5
        : dow === 1 || dow === 3 || dow === 5;
    if (match) {
      dates.push(candidate);
    }
    offset += 1;
  }
  return dates;
}

function resolveSmartTimeForChannel(channel: string): string {
  const ch = (channel || '').toLowerCase();
  if (ch.includes('tiktok')) return '18:00';
  if (ch.includes('instagram') || ch.includes('reel')) return '19:30';
  if (ch.includes('linkedin')) return '08:30';
  if (ch.includes('email') || ch.includes('newsletter')) return '09:00';
  if (ch.includes('youtube')) return '17:00';
  return '10:00';
}

export function BulkAutoScheduleModal({
  items,
  onApply,
  onClose,
}: BulkAutoScheduleModalProps) {
  const [startDate, setStartDate] = useState<string>(() => getTomorrowYmd());
  const [cadence, setCadence] = useState<AutoScheduleCadence>('daily');
  const [timeMode, setTimeMode] = useState<AutoScheduleTimeMode>('channel_smart');
  const [fixedTime, setFixedTime] = useState<string>('19:30');
  const [markScheduled, setMarkScheduled] = useState<boolean>(true);
  const [armAutoPublish, setArmAutoPublish] = useState<boolean>(false);

  const previewRows = useMemo(() => {
    const dates = generateCadenceDates(startDate, items.length, cadence);
    return items.map((item, idx) => {
      const ymd = dates[idx] ?? startDate;
      const timeWib =
        timeMode === 'channel_smart'
          ? resolveSmartTimeForChannel(item.channel)
          : normalizeScheduledTime(fixedTime);
      return {
        item,
        ymd,
        timeWib,
        scheduledFor: `${ymd}T${timeWib}`,
      };
    });
  }, [items, startDate, cadence, timeMode, fixedTime]);

  function handleConfirm() {
    const now = new Date().toISOString();
    const updated: ContentQueueItem[] = previewRows.map(({ item, timeWib, scheduledFor }) => ({
      ...item,
      scheduledFor,
      scheduledTime: timeWib,
      status:
        markScheduled && item.status !== 'Published'
          ? 'Scheduled'
          : item.status,
      autoPublishEnabled:
        item.status === 'Published'
          ? false
          : armAutoPublish
            ? true
            : item.autoPublishEnabled,
      autoPublishError: undefined,
      updatedAt: now,
    }));
    onApply(updated);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1E33]/65 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Smart Auto-Schedule Konten Terpilih"
    >
      <div className="bg-white border border-[#E6DFD5] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="px-6 py-4 bg-[#FAF6F0] border-b border-[#E6DFD5] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarClock className="w-5 h-5 text-[#1A7A62] shrink-0" />
            <div>
              <h2 className="text-base font-bold text-[#162A47]">
                Smart Auto-Schedule ({items.length} Konten Terpilih)
              </h2>
              <p className="text-xs text-[#475569]">
                Atur tanggal dan jam tayang WIB secara otomatis untuk seluruh item yang dicentang.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal jadwal otomatis"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#DDD4C7] text-[#475569] hover:text-[#162A47]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="bulk-sched-start"
                className="block text-xs font-semibold text-[#162A47] mb-1.5"
              >
                Tanggal Mulai Tayang
              </label>
              <input
                id="bulk-sched-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value || getTomorrowYmd())}
                className="w-full h-10 px-3 font-mono text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#1A7A62] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="bulk-sched-cadence"
                className="block text-xs font-semibold text-[#162A47] mb-1.5"
              >
                Pola Jeda Publikasi
              </label>
              <select
                id="bulk-sched-cadence"
                value={cadence}
                onChange={(e) => setCadence(e.target.value as AutoScheduleCadence)}
                className="w-full h-10 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#1A7A62] focus:outline-none"
              >
                <option value="daily">Setiap Hari (1 konten / hari)</option>
                <option value="every_2_days">Selang 1 Hari (tiap 2 hari)</option>
                <option value="mon_wed_fri">3x Seminggu (Senin, Rabu, Jumat)</option>
                <option value="weekdays">Hari Kerja Saja (Senin–Jumat)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[#162A47]">Pengaturan Jam Tayang (WIB)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTimeMode('channel_smart')}
                className={`p-3 text-left rounded-xl border transition-colors ${
                  timeMode === 'channel_smart'
                    ? 'bg-[#EEF7F4] border-[#1A7A62] text-[#162A47]'
                    : 'bg-[#FAF6F0]/50 border-[#DDD4C7] text-[#475569] hover:bg-[#FAF6F0]'
                }`}
              >
                <div className="text-xs font-bold">Jam Prime Time Otomatis per Kanal</div>
                <div className="text-[11px] text-[#475569] mt-0.5">
                  IG 19:30 · TikTok 18:00 · Email 09:00 · LinkedIn 08:30
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTimeMode('fixed')}
                className={`p-3 text-left rounded-xl border transition-colors ${
                  timeMode === 'fixed'
                    ? 'bg-[#EEF7F4] border-[#1A7A62] text-[#162A47]'
                    : 'bg-[#FAF6F0]/50 border-[#DDD4C7] text-[#475569] hover:bg-[#FAF6F0]'
                }`}
              >
                <div className="text-xs font-bold">Jam Seragam (Kustom WIB)</div>
                <div className="text-[11px] text-[#475569] mt-0.5">
                  Semua item terpilih dijadwalkan di jam yang sama
                </div>
              </button>
            </div>

            {timeMode === 'fixed' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="time"
                  aria-label="Jam tayang seragam WIB"
                  value={fixedTime}
                  onChange={(e) => setFixedTime(e.target.value)}
                  className="h-9 px-3 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
                {INSTAGRAM_PRIME_TIMES.map((preset) => (
                  <button
                    key={preset.time}
                    type="button"
                    onClick={() => setFixedTime(preset.time)}
                    className={`h-8 px-2.5 text-xs font-semibold rounded-md border ${
                      fixedTime === preset.time
                        ? 'bg-[#162A47] text-white border-[#162A47]'
                        : 'bg-[#FAF6F0] text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-3.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-2">
            <label className="flex items-center gap-2.5 text-xs text-[#162A47] cursor-pointer">
              <input
                type="checkbox"
                checked={markScheduled}
                onChange={(e) => setMarkScheduled(e.target.checked)}
                className="w-4 h-4 accent-[#1A7A62]"
              />
              <span>
                Otomatis ubah status konten menjadi <strong>Scheduled</strong> (selain yang sudah Published)
              </span>
            </label>
            <label className="flex items-center gap-2.5 text-xs text-[#162A47] cursor-pointer">
              <input
                type="checkbox"
                checked={armAutoPublish}
                onChange={(e) => setArmAutoPublish(e.target.checked)}
                className="w-4 h-4 accent-[#1A7A62]"
              />
              <span>
                Sekaligus aktifkan saklar <strong>Auto-Publish Terjadwal (WIB)</strong> untuk dikirim ke Webhook saat jatuh tempo
              </span>
            </label>
          </div>

          {/* Preview list */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#162A47]">
              Pratinjau Jadwal ({Math.min(6, previewRows.length)} dari {previewRows.length} item)
            </div>
            <div className="border border-[#E6DFD5] rounded-xl divide-y divide-[#E6DFD5] overflow-hidden">
              {previewRows.slice(0, 6).map(({ item, ymd, timeWib }) => (
                <div
                  key={item.id}
                  className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs bg-white"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#162A47] truncate">{item.title}</div>
                    <div className="text-[11px] text-[#64748B]">
                      {item.brandName} · {item.channel}
                    </div>
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-[#1A7A62] whitespace-nowrap shrink-0">
                    {ymd} · {timeWib} WIB
                  </div>
                </div>
              ))}
              {previewRows.length > 6 && (
                <div className="px-3.5 py-2 text-[11px] text-[#64748B] bg-[#FAF6F0]">
                  +{previewRows.length - 6} item lainnya dijadwalkan berurutan hingga{' '}
                  <span className="font-mono tabular-nums font-semibold text-[#162A47]">
                    {previewRows[previewRows.length - 1]?.ymd}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E6DFD5]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 text-xs font-semibold text-[#475569] bg-white border border-[#DDD4C7] rounded-lg hover:text-[#162A47]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>Terapkan Jadwal ({items.length} Item)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
