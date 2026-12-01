import {
  Check,
  CheckSquare,
  ClipboardList,
  Copy,
  Download,
  Printer,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  exportProductionBriefToMarkdown,
  extractVisualCuesFromBody,
  formatProductionBriefForWhatsApp,
} from '../lib/exporters';
import type { ContentQueueItem } from '../shared/marketingTypes';

interface ProductionBriefModalProps {
  allItems: ContentQueueItem[];
  filteredItems: ContentQueueItem[];
  activeFilterSummary: string;
  onMarkItemsInProduction: (ids: string[]) => void;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function ProductionBriefModal({
  allItems,
  filteredItems,
  activeFilterSummary,
  onMarkItemsInProduction,
  onClose,
  onNotify,
}: ProductionBriefModalProps) {
  const [scope, setScope] = useState<'filtered' | 'pending'>('filtered');
  const [includeFullScript, setIncludeFullScript] = useState(true);
  const [includeShotList, setIncludeShotList] = useState(true);
  const [includeChecklist, setIncludeChecklist] = useState(true);
  const [copiedWa, setCopiedWa] = useState(false);

  const briefItems = useMemo(() => {
    const source =
      scope === 'pending'
        ? allItems.filter((it) => it.status === 'Draft' || it.status === 'In Production')
        : filteredItems;
    return [...source].sort((a, b) =>
      (a.scheduledFor || '9999').localeCompare(b.scheduledFor || '9999')
    );
  }, [scope, allItems, filteredItems]);

  const draftIdsInBrief = useMemo(
    () => briefItems.filter((it) => it.status === 'Draft').map((it) => it.id),
    [briefItems]
  );

  const stats = useMemo(() => {
    const uniqueBrands = new Set(briefItems.map((it) => it.brandName)).size;
    const videoCount = briefItems.filter((it) =>
      /(reel|tiktok|youtube|video|short|script)/i.test(`${it.channel} ${it.contentType}`)
    ).length;
    const readyVisualCount = briefItems.filter(
      (it) => Boolean(it.imageUrl) || (it.carouselImageUrls?.length ?? 0) > 0
    ).length;
    return { uniqueBrands, videoCount, readyVisualCount };
  }, [briefItems]);

  const briefTitle =
    scope === 'pending'
      ? 'Brief Produksi & Syuting — Menunggu Produksi'
      : `Brief Produksi & Syuting — ${activeFilterSummary}`;

  function handleCopyWhatsApp() {
    if (briefItems.length === 0) return;
    const text = formatProductionBriefForWhatsApp(briefItems, {
      briefTitle,
      includeFullScript,
      includeShotList,
      includeChecklist,
    });
    navigator.clipboard?.writeText(text);
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2000);
    onNotify(
      `Brief Produksi (${briefItems.length} konten) disalin dalam format WhatsApp siap kirim ke asisten/tim.`
    );
  }

  function handleDownloadMd() {
    if (briefItems.length === 0) return;
    exportProductionBriefToMarkdown(briefItems, {
      briefTitle,
      includeFullScript,
      includeShotList,
      includeChecklist,
    });
    onNotify(`Dokumen Brief Produksi (${briefItems.length} konten) berhasil diunduh (.md).`);
  }

  function handlePrintPdf() {
    if (briefItems.length === 0) return;
    window.print();
  }

  return (
    <div
      className="production-brief-print-root fixed inset-0 z-50 bg-[#162A47]/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Brief Produksi dan Handoff Asisten"
    >
      <div className="production-brief-sheet bg-white border border-[#E6DFD5] rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Modal Header (Hidden on Print) */}
        <div className="no-print bg-[#162A47] px-5 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#5EEAD4]">
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Assistant Handoff &amp; Shooting Day Sheet</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
              Paket Brief Produksi &amp; Syuting Harian
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={briefItems.length === 0}
              onClick={handleCopyWhatsApp}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap"
            >
              {copiedWa ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedWa ? 'Tersalin untuk WA!' : 'Salin Brief WhatsApp'}</span>
            </button>
            <button
              type="button"
              disabled={briefItems.length === 0}
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              disabled={briefItems.length === 0}
              onClick={handleDownloadMd}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-slate-100 bg-white/10 hover:bg-white/20 rounded-lg disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.MD</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Brief Produksi"
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* Controls Bar (Hidden on Print) */}
        <div className="no-print px-5 py-3 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#DDD4C7] rounded-lg">
              <button
                type="button"
                onClick={() => setScope('filtered')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  scope === 'filtered'
                    ? 'bg-[#162A47] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                Sesuai Filter Aktif{' '}
                <span className="font-mono tabular-nums">({filteredItems.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setScope('pending')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  scope === 'pending'
                    ? 'bg-[#162A47] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                Menunggu Produksi{' '}
                <span className="font-mono tabular-nums">
                  ({allItems.filter((i) => i.status === 'Draft' || i.status === 'In Production').length})
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#334155]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeShotList}
                  onChange={(e) => setIncludeShotList(e.target.checked)}
                  className="accent-[#1A7A62]"
                />
                <span>Shot List / Cue Visual</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFullScript}
                  onChange={(e) => setIncludeFullScript(e.target.checked)}
                  className="accent-[#1A7A62]"
                />
                <span>Naskah Lengkap</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeChecklist}
                  onChange={(e) => setIncludeChecklist(e.target.checked)}
                  className="accent-[#1A7A62]"
                />
                <span>Checklist Asisten</span>
              </label>
            </div>
          </div>

          {draftIdsInBrief.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onMarkItemsInProduction(draftIdsInBrief);
                onNotify(
                  `${draftIdsInBrief.length} item Draft di brief ini ditandai "In Production".`
                );
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
            >
              <CheckSquare className="w-3.5 h-3.5 text-[#E87D1E]" />
              <span>Tandai {draftIdsInBrief.length} Draft → In Production</span>
            </button>
          )}
        </div>

        {/* Printable Sheet Content */}
        <div className="production-brief-body flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-white">
          {/* Document Header */}
          <div className="pb-4 border-b border-[#E6DFD5] flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#1A7A62]">
                Marketeam AI · Lembar Operasional Produksi
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#162A47] mt-0.5">
                {briefTitle}
              </h3>
              <p className="text-xs text-[#64748B] mt-1">
                Dibuat pada{' '}
                {new Date().toLocaleDateString('id-ID', {
                  weekday: 'long',
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs">
              <div>
                <div className="text-[#64748B]">Total Konten</div>
                <div className="font-mono text-base font-bold text-[#162A47] tabular-nums">
                  {briefItems.length}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Video / Script</div>
                <div className="font-mono text-base font-bold text-[#D26D14] tabular-nums">
                  {stats.videoCount}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Visual Siap</div>
                <div className="font-mono text-base font-bold text-[#1A7A62] tabular-nums">
                  {stats.readyVisualCount}/{briefItems.length}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Klien</div>
                <div className="font-mono text-base font-bold text-[#162A47] tabular-nums">
                  {stats.uniqueBrands}
                </div>
              </div>
            </div>
          </div>

          {briefItems.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <p className="text-sm font-bold text-[#162A47]">
                Tidak ada konten dalam cakupan brief ini
              </p>
              <p className="text-xs text-[#64748B]">
                Ubah cakupan ke &ldquo;Sesuai Filter Aktif&rdquo; atau tambahkan item Draft baru di Content Queue.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {briefItems.map((item, idx) => {
                const cues = extractVisualCuesFromBody(item.body);
                const visualStatus =
                  item.carouselImageUrls && item.carouselImageUrls.length > 0
                    ? `Carousel ${item.carouselImageUrls.length} Slide Siap`
                    : item.imageUrl
                    ? 'Poster Siap'
                    : 'Perlu Visual / Foto';

                return (
                  <article
                    key={item.id}
                    className="p-4 border border-[#E6DFD5] rounded-xl space-y-3 break-inside-avoid"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[#F1EAE0]">
                      <div className="min-w-0">
                        <div className="text-xs text-[#64748B]">
                          <span className="font-mono font-bold text-[#162A47] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-semibold text-[#162A47]">{item.brandName}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.channel}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.contentType}</span>
                        </div>
                        <h4 className="text-sm font-bold text-[#162A47] mt-0.5">{item.title}</h4>
                      </div>

                      <div className="text-right text-[11px] font-mono tabular-nums text-[#475569] shrink-0">
                        <div className="font-semibold text-[#162A47]">
                          {item.status} · {visualStatus}
                        </div>
                        <div>
                          {item.scheduledFor
                            ? `Jadwal: ${item.scheduledFor.replace('T', ' ')}`
                            : 'Belum dijadwalkan'}
                        </div>
                      </div>
                    </div>

                    {includeShotList && cues.length > 0 && (
                      <div className="p-3 bg-[#FAF6F0] rounded-lg space-y-1">
                        <div className="text-[11px] font-bold text-[#D26D14]">
                          Shot List &amp; Arahan Visual ({cues.length})
                        </div>
                        <ul className="space-y-1 text-xs text-[#162A47]">
                          {cues.map((cue, cIdx) => (
                            <li key={cIdx} className="leading-snug">
                              <span className="font-mono text-[#64748B] mr-1.5">
                                {cIdx + 1}.
                              </span>
                              {cue}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {includeFullScript && (
                      <div className="text-xs text-[#334155] whitespace-pre-wrap leading-relaxed">
                        {item.body}
                      </div>
                    )}

                    {includeChecklist && (
                      <div className="pt-2.5 border-t border-[#F1EAE0] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#475569]">
                        <span>[ ] Naskah &amp; intonasi final</span>
                        <span>[ ] Foto / footage aset siap</span>
                        <span>[ ] Rekam / desain selesai</span>
                        <span>[ ] Siap jadwal &amp; tayang</span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
