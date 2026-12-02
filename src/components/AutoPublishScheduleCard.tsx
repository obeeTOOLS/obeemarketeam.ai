import React from 'react';
import { AlertCircle, CalendarClock, CheckCircle2, Clock, Sparkles, X } from 'lucide-react';
import {
  buildScheduledWibInfo,
  ContentQueueItem,
  extractScheduledTimeFromString,
  extractScheduledYmdDate,
  formatScheduledCountdown,
  INSTAGRAM_PRIME_TIMES,
  normalizeScheduledTime,
} from '../shared/marketingTypes';

interface AutoPublishScheduleCardProps {
  item: ContentQueueItem;
  webhookReady: boolean;
  webhookHostLabel?: string;
  nowMs: number;
  onUpdateItem: (item: ContentQueueItem) => void;
  onOpenWebhookTab: () => void;
}

function getDefaultScheduleDateYmd(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const AutoPublishScheduleCard: React.FC<AutoPublishScheduleCardProps> = ({
  item,
  webhookReady,
  webhookHostLabel,
  nowMs,
  onUpdateItem,
  onOpenWebhookTab,
}) => {
  const dateYmd = extractScheduledYmdDate(item.scheduledFor);
  const timeWib = normalizeScheduledTime(
    item.scheduledTime || extractScheduledTimeFromString(item.scheduledFor) || '09:00'
  );
  const isArmed = Boolean(item.autoPublishEnabled && item.status !== 'Published');
  const scheduleInfo = buildScheduledWibInfo(item.scheduledFor, timeWib);
  const isInstagram = item.channel.toLowerCase().includes('instagram');
  const missingVisual = isInstagram && !item.imageUrl?.trim() && !item.videoUrl?.trim();

  const handleToggleAutoPublish = () => {
    const nowIso = new Date().toISOString();
    if (isArmed) {
      onUpdateItem({
        ...item,
        autoPublishEnabled: false,
        autoPublishError: undefined,
        updatedAt: nowIso,
      });
      return;
    }

    const nextDate = dateYmd || getDefaultScheduleDateYmd();
    const nextStatus =
      item.status === 'Draft' || item.status === 'In Production' ? 'Scheduled' : item.status;

    onUpdateItem({
      ...item,
      scheduledFor: nextDate,
      scheduledTime: timeWib,
      status: nextStatus,
      autoPublishEnabled: true,
      autoPublishError: undefined,
      updatedAt: nowIso,
    });
  };

  return (
    <div
      className={`p-4 rounded-xl border space-y-3.5 transition-colors ${
        isArmed
          ? 'bg-[#F2FBF8] border-[#1A7A62]/40'
          : 'bg-white border-[#E6DFD5]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
              isArmed
                ? 'bg-[#1A7A62] border-[#1A7A62] text-white'
                : 'bg-[#FAF6F0] border-[#E6DFD5] text-[#162A47]'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#162A47]">
              Jadwal Tayang &amp; Auto-Publish Terjadwal (WIB)
            </div>
            <p className="text-[11px] text-[#64748B]">
              Atur tanggal + jam tayang WIB. Saat diaktifkan, konten otomatis dikirim ke Webhook Make.com tepat waktu.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={item.status === 'Published'}
          onClick={handleToggleAutoPublish}
          className={`inline-flex items-center gap-2 h-9 px-3.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-50 ${
            isArmed
              ? 'bg-[#1A7A62] hover:bg-[#14634F] text-white border-[#1A7A62]'
              : 'bg-white hover:bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isArmed ? 'bg-[#5EEAD4]' : 'bg-[#CBD5E1]'
            }`}
          />
          <span>
            {item.status === 'Published'
              ? 'Sudah Tayang'
              : isArmed
                ? 'Auto-Publish: AKTIF'
                : 'Aktifkan Auto-Publish'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-4">
          <label
            htmlFor="q-edit-schedule-date"
            className="block text-[11px] font-semibold text-[#475569] mb-1"
          >
            Tanggal Tayang
          </label>
          <input
            id="q-edit-schedule-date"
            type="date"
            value={dateYmd}
            onChange={(e) =>
              onUpdateItem({
                ...item,
                scheduledFor: e.target.value,
                scheduledTime: item.scheduledTime || '09:00',
                autoPublishError: undefined,
                updatedAt: new Date().toISOString(),
              })
            }
            className="w-full h-9 px-3 text-xs font-mono text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="q-edit-schedule-time"
            className="block text-[11px] font-semibold text-[#475569] mb-1"
          >
            Jam Tayang (WIB)
          </label>
          <div className="relative">
            <Clock className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="q-edit-schedule-time"
              type="time"
              value={timeWib}
              onChange={(e) =>
                onUpdateItem({
                  ...item,
                  scheduledFor: dateYmd || getDefaultScheduleDateYmd(),
                  scheduledTime: normalizeScheduledTime(e.target.value),
                  autoPublishError: undefined,
                  updatedAt: new Date().toISOString(),
                })
              }
              className="w-full h-9 pl-8 pr-2.5 text-xs font-mono text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            />
          </div>
        </div>

        <div className="md:col-span-5">
          <div className="text-[11px] font-semibold text-[#475569] mb-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#E87D1E]" />
            <span>Preset Prime Time WIB</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {INSTAGRAM_PRIME_TIMES.map((preset) => {
              const active = timeWib === preset.time;
              return (
                <button
                  key={preset.time}
                  type="button"
                  onClick={() =>
                    onUpdateItem({
                      ...item,
                      scheduledFor: dateYmd || getDefaultScheduleDateYmd(),
                      scheduledTime: preset.time,
                      autoPublishError: undefined,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className={`h-9 px-2.5 text-[11px] font-mono font-semibold rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#162A47] text-white border-[#162A47]'
                      : 'bg-white text-[#475569] border-[#DDD4C7] hover:bg-[#FAF6F0]'
                  }`}
                >
                  {preset.time}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Readiness & Countdown Strip */}
      {isArmed && (
        <div className="pt-2 border-t border-[#1A7A62]/20 space-y-2">
          {missingVisual && (
            <div className="flex items-start gap-2 p-2.5 bg-[#FFF7ED] border border-[#F59E3F]/50 rounded-lg text-xs text-[#9A3412]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E87D1E]" />
              <span>
                <strong>Media belum terlampir:</strong> Unggah poster/Kartu Visual atau video Reels MP4 di bawah agar Instagram tidak menolak postingan otomatis ini.
              </span>
            </div>
          )}

          {!webhookReady && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#FEF2F2] border border-[#DF5B42]/40 rounded-lg text-xs text-[#991B1B]">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#DF5B42]" />
                <span>URL Webhook untuk <strong>{item.brandName}</strong> belum terpasang.</span>
              </div>
              <button
                type="button"
                onClick={onOpenWebhookTab}
                className="text-xs font-bold underline hover:text-[#7F1D1D]"
              >
                Atur Webhook →
              </button>
            </div>
          )}

          {!missingVisual && webhookReady && scheduleInfo && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#1A7A62]">
              <div className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {formatScheduledCountdown(scheduleInfo.ms, nowMs)} ({scheduleInfo.dateYmd} ·{' '}
                  {scheduleInfo.timeWib} WIB)
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#475569]">
                Target: {webhookHostLabel || 'Webhook Make.com'}
              </span>
            </div>
          )}
        </div>
      )}

      {item.autoPublishError && (
        <div className="flex items-start justify-between gap-2 p-2.5 bg-[#FEF2F2] border border-[#DF5B42]/40 rounded-lg text-xs text-[#991B1B]">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DF5B42]" />
            <span>
              <strong>Catatan Auto-Publish terakhir:</strong> {item.autoPublishError}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateItem({
                ...item,
                autoPublishError: undefined,
                updatedAt: new Date().toISOString(),
              })
            }
            aria-label="Hapus catatan error"
            className="p-0.5 text-[#991B1B] hover:text-[#7F1D1D]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
