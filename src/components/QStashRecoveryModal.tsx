import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  CloudDownload,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  requestRecoverCloudScheduledItems,
  type RecoverCloudScheduledResponse,
  type RecoveredCloudScheduledItem,
} from '../lib/apiClient';
import type { ContentQueueItem } from '../shared/marketingTypes';

interface QStashRecoveryModalProps {
  existingItems: ContentQueueItem[];
  onRestoreItems: (params: {
    updatedItems: ContentQueueItem[];
    newItems: ContentQueueItem[];
  }) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

interface AnalyzedRecoveryEntry {
  recovered: RecoveredCloudScheduledItem;
  matchedExisting: ContentQueueItem | null;
  needsRecovery: boolean;
  reasons: string[];
}

function formatWibReadable(dateYmd: string, timeHm: string): string {
  if (!dateYmd) return 'Jadwal Cloud';
  const parsed = Date.parse(`${dateYmd}T${timeHm || '09:00'}:00+07:00`);
  if (!Number.isFinite(parsed)) {
    return `${dateYmd}${timeHm ? ` · ${timeHm} WIB` : ''}`;
  }
  const dateStr = new Date(parsed).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
  return `${dateStr} · ${timeHm || '09:00'} WIB`;
}

export function QStashRecoveryModal({
  existingItems,
  onRestoreItems,
  onNotify,
  onClose,
}: QStashRecoveryModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<RecoverCloudScheduledResponse | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [restoring, setRestoring] = useState(false);

  const existingById = useMemo(() => {
    const map = new Map<string, ContentQueueItem>();
    for (const item of existingItems) {
      map.set(item.id, item);
    }
    return map;
  }, [existingItems]);

  const analyzedEntries = useMemo<AnalyzedRecoveryEntry[]>(() => {
    if (!response) return [];
    return response.items.map((recovered) => {
      const matchedExisting = existingById.get(recovered.itemId) ?? null;
      const reasons: string[] = [];

      const recoveredMediaCount = Math.max(
        recovered.carouselImageUrls?.length ?? 0,
        recovered.imageUrl ? 1 : 0,
        recovered.videoUrl ? 1 : 0
      );

      if (!matchedExisting) {
        reasons.push('Belum ada di Content Queue');
      } else {
        const existingMediaCount = Math.max(
          matchedExisting.carouselImageUrls?.length ?? 0,
          matchedExisting.imageUrl ? 1 : 0,
          matchedExisting.videoUrl ? 1 : 0
        );
        if (
          matchedExisting.status === 'Draft' ||
          matchedExisting.status === 'In Production'
        ) {
          reasons.push(`Status saat ini ${matchedExisting.status}`);
        }
        if (recoveredMediaCount > existingMediaCount) {
          reasons.push(
            recovered.carouselImageUrls && recovered.carouselImageUrls.length > 1
              ? `${recovered.carouselImageUrls.length} slide visual hilang di Queue`
              : 'Visual/poster hilang di Queue'
          );
        }
        if (
          recovered.qstashState === 'pending' &&
          (!matchedExisting.autoPublishEnabled ||
            matchedExisting.cloudScheduleMessageId !== recovered.messageId)
        ) {
          reasons.push('Auto-Publish 24/7 nonaktif / terputus');
        }
        if (
          recovered.scheduledFor &&
          matchedExisting.scheduledFor !== recovered.scheduledFor
        ) {
          reasons.push(`Jadwal berubah (Cloud: ${recovered.scheduledFor})`);
        }
      }

      return {
        recovered,
        matchedExisting,
        needsRecovery: reasons.length > 0,
        reasons,
      };
    });
  }, [response, existingById]);

  const runScan = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await requestRecoverCloudScheduledItems();
      setResponse(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memindai riwayat jadwal Cloud QStash.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runScan();
  }, [runScan]);

  // Auto-select all items detected as reset/missing whenever scan results change
  useEffect(() => {
    if (!response) return;
    const autoIds = new Set<string>();
    for (const entry of analyzedEntries) {
      if (entry.needsRecovery) {
        autoIds.add(entry.recovered.messageId);
      }
    }
    setSelectedKeys(autoIds);
  }, [response, analyzedEntries]);

  const needsRecoveryCount = useMemo(
    () => analyzedEntries.filter((e) => e.needsRecovery).length,
    [analyzedEntries]
  );

  function toggleSelection(messageId: string) {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(messageId)) {
        next.delete(messageId);
      } else {
        next.add(messageId);
      }
      return next;
    });
  }

  function handleSelectOnlyReset() {
    setSelectedKeys(
      new Set(
        analyzedEntries
          .filter((e) => e.needsRecovery)
          .map((e) => e.recovered.messageId)
      )
    );
  }

  function handleSelectAll() {
    setSelectedKeys(new Set(analyzedEntries.map((e) => e.recovered.messageId)));
  }

  function handleClearSelection() {
    setSelectedKeys(new Set());
  }

  function handleApplyRestore() {
    if (selectedKeys.size === 0 || restoring) return;
    setRestoring(true);
    try {
      const nowIso = new Date().toISOString();
      const updatedItems: ContentQueueItem[] = [];
      const newItems: ContentQueueItem[] = [];

      for (const entry of analyzedEntries) {
        if (!selectedKeys.has(entry.recovered.messageId)) continue;
        const rec = entry.recovered;
        const existing = entry.matchedExisting;
        const isPending = rec.qstashState === 'pending';
        const isDelivered = rec.qstashState === 'delivered';

        const restoredFields: Partial<ContentQueueItem> = {
          brandName: rec.brandName || existing?.brandName || 'Brand',
          title: rec.title || existing?.title || 'Konten Terjadwal',
          channel: rec.channel || existing?.channel || 'Instagram',
          contentType: rec.contentType || existing?.contentType || 'Carousel',
          body: rec.body || existing?.body || '',
          metadataSummary:
            rec.metadataSummary ||
            existing?.metadataSummary ||
            'Dipulihkan dari Cloud Auto-Publish 24/7',
          scheduledFor: rec.scheduledFor || existing?.scheduledFor || '',
          scheduledTime: rec.scheduledTime || existing?.scheduledTime || '09:00',
          status: isDelivered ? 'Published' : 'Scheduled',
          imageUrl: rec.imageUrl || existing?.imageUrl,
          carouselImageUrls:
            rec.carouselImageUrls && rec.carouselImageUrls.length > 0
              ? rec.carouselImageUrls
              : existing?.carouselImageUrls,
          videoUrl: rec.videoUrl || existing?.videoUrl,
          videoDurationSec: rec.videoDurationSec ?? existing?.videoDurationSec,
          mediaType: rec.mediaType ?? existing?.mediaType,
          imageAspectRatio: rec.imageAspectRatio ?? existing?.imageAspectRatio,
          leadCtaKeyword: rec.leadCtaKeyword ?? existing?.leadCtaKeyword,
          tiktokCaption: rec.tiktokCaption ?? existing?.tiktokCaption,
          publishTargets: rec.publishTargets ?? existing?.publishTargets,
          instagramUserTags: rec.instagramUserTags ?? existing?.instagramUserTags,
          instagramCollaborators:
            rec.instagramCollaborators ?? existing?.instagramCollaborators,
          autoPublishEnabled: isPending,
          cloudScheduleMessageId: isPending ? rec.messageId : undefined,
          cloudScheduleAtIso: isPending ? rec.scheduledAtIso : undefined,
          autoPublishError: undefined,
          publishedAt: isDelivered ? rec.scheduledAtIso || nowIso : existing?.publishedAt,
          updatedAt: nowIso,
        };

        if (existing) {
          updatedItems.push({
            ...existing,
            ...restoredFields,
          });
        } else {
          newItems.push({
            id: rec.itemId,
            brandName: restoredFields.brandName || 'Brand',
            title: restoredFields.title || 'Konten Terjadwal',
            agentSource: 'copywriter',
            channel: restoredFields.channel || 'Instagram',
            contentType: restoredFields.contentType || 'Carousel',
            body: restoredFields.body || '',
            metadataSummary:
              restoredFields.metadataSummary || 'Dipulihkan dari Cloud Auto-Publish 24/7',
            status: restoredFields.status || 'Scheduled',
            scheduledFor: restoredFields.scheduledFor || '',
            scheduledTime: restoredFields.scheduledTime || '09:00',
            imageUrl: restoredFields.imageUrl,
            carouselImageUrls: restoredFields.carouselImageUrls,
            videoUrl: restoredFields.videoUrl,
            videoDurationSec: restoredFields.videoDurationSec,
            mediaType: restoredFields.mediaType,
            imageAspectRatio: restoredFields.imageAspectRatio,
            leadCtaKeyword: restoredFields.leadCtaKeyword,
            tiktokCaption: restoredFields.tiktokCaption,
            publishTargets: restoredFields.publishTargets,
            instagramUserTags: restoredFields.instagramUserTags,
            instagramCollaborators: restoredFields.instagramCollaborators,
            autoPublishEnabled: restoredFields.autoPublishEnabled,
            cloudScheduleMessageId: restoredFields.cloudScheduleMessageId,
            cloudScheduleAtIso: restoredFields.cloudScheduleAtIso,
            publishedAt: restoredFields.publishedAt,
            revisionCount: 0,
            updatedAt: nowIso,
          });
        }
      }

      onRestoreItems({ updatedItems, newItems });
      const totalRestored = updatedItems.length + newItems.length;
      onNotify(
        `${totalRestored} konten terjadwal (slide visual, caption, jadwal WIB & Auto-Publish 24/7) berhasil dipulihkan dan disimpan ke Cloud!`
      );
      onClose();
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-[2px] p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-white border border-[#E6DFD5] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#162A47] px-5 py-4 flex items-start justify-between gap-3 text-white shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#1A7A62]/25 border border-[#5EEAD4]/35 text-[#5EEAD4] flex items-center justify-center shrink-0 mt-0.5">
              <CloudDownload className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold leading-snug">
                Pulihkan Jadwal &amp; Visual dari Cloud Auto-Publish 24/7
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                Menarik kembali slide visual jadi, caption final, tanggal &amp; jam tayang WIB,
                serta koneksi jadwal aktif dari server Cloud (Upstash QStash).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pemulihan"
            className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#FAF6F0]/60">
          {loading ? (
            <div className="py-14 flex flex-col items-center justify-center text-center gap-3">
              <Loader2 className="w-8 h-8 text-[#1A7A62] animate-spin" />
              <div>
                <p className="text-sm font-semibold text-[#162A47]">
                  Memindai jadwal aktif &amp; riwayat kirim di Cloud 24/7...
                </p>
                <p className="text-xs text-[#64748B] mt-1">
                  Mengambil slide Carousel, caption final, dan jadwal tayang WIB yang tersimpan.
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm leading-relaxed">
                  <p className="font-bold">Gagal membaca data jadwal Cloud</p>
                  <p className="mt-0.5">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void runScan()}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Coba Pindai Ulang</span>
              </button>
            </div>
          ) : analyzedEntries.length === 0 ? (
            <div className="py-12 px-6 rounded-xl bg-white border border-[#E6DFD5] text-center space-y-2.5">
              <CalendarClock className="w-8 h-8 text-[#94A3B8] mx-auto" />
              <p className="text-sm font-bold text-[#162A47]">
                Belum Ada Jadwal Cloud yang Ditemukan
              </p>
              <p className="text-xs text-[#64748B] max-w-md mx-auto leading-relaxed">
                Tidak ada pesan jadwal aktif atau riwayat kirim terbaru di Upstash QStash (
                {response?.scannedEvents ?? 0} event dipindai).
              </p>
            </div>
          ) : (
            <>
              {/* Summary Strip */}
              <div className="p-3.5 rounded-xl bg-white border border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#162A47]">
                    <ShieldCheck className="w-4 h-4 text-[#1A7A62]" />
                    <span>
                      Ditemukan {analyzedEntries.length} konten di Cloud (
                      {response?.pendingCount ?? 0} aktif menunggu tayang ·{' '}
                      {response?.deliveredCount ?? 0} sudah terkirim)
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    {needsRecoveryCount > 0
                      ? `${needsRecoveryCount} konten terdeteksi ter-reset/hilang di Queue dan sudah dicentang otomatis untuk dipulihkan.`
                      : 'Semua jadwal Cloud sudah sinkron dengan Content Queue Anda.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {needsRecoveryCount > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectOnlyReset}
                      className="h-7 px-2.5 text-[11px] font-semibold text-[#D26D14] bg-[#FFF7ED] hover:bg-[#FDE6CE] border border-[#E87D1E]/35 rounded-lg"
                    >
                      Pilih Ter-reset ({needsRecoveryCount})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE8DD] border border-[#DDD4C7] rounded-lg"
                  >
                    Pilih Semua
                  </button>
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="h-7 px-2.5 text-[11px] font-medium text-[#64748B] hover:text-[#162A47] rounded-lg"
                  >
                    Kosongkan
                  </button>
                  <button
                    type="button"
                    onClick={() => void runScan()}
                    title="Pindai ulang server Cloud"
                    aria-label="Pindai ulang server Cloud"
                    className="h-7 w-7 inline-flex items-center justify-center text-[#475569] hover:text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Recovered Items List */}
              <div className="space-y-2.5">
                {analyzedEntries.map((entry) => {
                  const { recovered, needsRecovery, reasons } = entry;
                  const checked = selectedKeys.has(recovered.messageId);
                  const slides =
                    recovered.carouselImageUrls && recovered.carouselImageUrls.length > 0
                      ? recovered.carouselImageUrls
                      : recovered.imageUrl
                        ? [recovered.imageUrl]
                        : [];

                  return (
                    <label
                      key={recovered.messageId}
                      className={`block p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        checked
                          ? 'bg-[#EEF7F4]/70 border-[#1A7A62] shadow-[0_1px_4px_rgba(26,122,98,0.12)]'
                          : 'bg-white border-[#E6DFD5] hover:border-[#CBBFA9]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="pt-0.5 shrink-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelection(recovered.messageId)}
                            className="w-4 h-4 rounded accent-[#1A7A62] cursor-pointer"
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded bg-[#162A47] text-white">
                                {recovered.brandName}
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                                  recovered.qstashState === 'pending'
                                    ? 'bg-[#E6F5F0] text-[#14634F] border border-[#1A7A62]/25'
                                    : recovered.qstashState === 'delivered'
                                      ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {recovered.qstashState === 'pending'
                                  ? 'Aktif Menunggu Tayang'
                                  : recovered.qstashState === 'delivered'
                                    ? 'Sudah Terkirim'
                                    : 'Riwayat Cloud'}
                              </span>
                              {needsRecovery ? (
                                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#FFF7ED] text-[#C2410C] border border-[#FDBA74]">
                                  Terdeteksi Ter-reset
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-100 text-slate-600">
                                  <CheckCircle2 className="w-3 h-3 text-[#1A7A62]" />
                                  Sudah Sesuai
                                </span>
                              )}
                            </div>

                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#162A47] tabular-nums">
                              <CalendarClock className="w-3.5 h-3.5 text-[#1A7A62]" />
                              {formatWibReadable(
                                recovered.scheduledFor,
                                recovered.scheduledTime
                              )}
                            </span>
                          </div>

                          <div>
                            <p className="text-xs sm:text-sm font-bold text-[#162A47] leading-snug">
                              {recovered.title}
                            </p>
                            {recovered.body && (
                              <p className="text-[11px] text-[#475569] line-clamp-2 mt-0.5 leading-relaxed">
                                {recovered.body}
                              </p>
                            )}
                          </div>

                          {/* Visual Strip */}
                          {(slides.length > 0 || recovered.videoUrl) && (
                            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                              {slides.slice(0, 6).map((url, idx) => (
                                <div
                                  key={`${recovered.messageId}-slide-${idx}`}
                                  className="relative w-12 h-12 rounded-lg overflow-hidden border border-[#E6DFD5] bg-[#FAF6F0] shrink-0"
                                >
                                  <img
                                    src={url}
                                    alt={`Slide ${idx + 1}`}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover block"
                                  />
                                  {slides.length > 1 && (
                                    <span className="absolute bottom-0.5 right-0.5 px-1 text-[9px] font-bold leading-tight rounded bg-[#162A47]/85 text-white tabular-nums">
                                      {idx + 1}
                                    </span>
                                  )}
                                </div>
                              ))}
                              {slides.length > 6 && (
                                <span className="px-2 py-1 text-[10px] font-bold rounded-lg bg-[#FAF6F0] border border-[#E6DFD5] text-[#475569]">
                                  +{slides.length - 6} slide
                                </span>
                              )}
                              <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF6F0] border border-[#E6DFD5] text-[10px] font-semibold text-[#162A47]">
                                {recovered.videoUrl ? (
                                  <>
                                    <Video className="w-3 h-3 text-[#E87D1E]" />
                                    <span>Video Reels/TikTok</span>
                                  </>
                                ) : slides.length > 1 ? (
                                  <>
                                    <Layers className="w-3 h-3 text-[#1A7A62]" />
                                    <span>Carousel {slides.length} Slide</span>
                                  </>
                                ) : (
                                  <>
                                    <ImageIcon className="w-3 h-3 text-[#1A7A62]" />
                                    <span>Poster / Single Visual</span>
                                  </>
                                )}
                              </div>
                            </div>
                          )}

                          {reasons.length > 0 && (
                            <div className="text-[11px] text-[#9A3412] bg-[#FFF7ED]/80 border border-[#FED7AA] rounded-lg px-2.5 py-1.5">
                              <strong>Perubahan yang terdeteksi:</strong> {reasons.join(' · ')}
                            </div>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-white border-t border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <p className="text-[11px] text-[#64748B]">
            Catatan: Pemulihan mengembalikan slide visual jadi, caption, jadwal WIB &amp; status
            Auto-Publish 24/7 secara penuh ke Cloud Firestore.
          </p>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 text-xs font-semibold text-[#475569] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={selectedKeys.size === 0 || restoring || loading}
              onClick={handleApplyRestore}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] disabled:opacity-45 rounded-xl transition-colors shadow-xs"
            >
              {restoring ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>
                Pulihkan Terpilih ke Content Queue ({selectedKeys.size})
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
