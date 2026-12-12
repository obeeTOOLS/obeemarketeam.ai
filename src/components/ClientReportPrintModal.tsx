import { Check, Copy, FileText, Printer, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildAutoExecutiveNote,
  computeChannelBreakdown,
  computeKpiSummary,
  filterQueueForReport,
  filterReportsForScope,
  formatClientReportForWhatsApp,
  getTimeframeLabel,
  REPORT_TIMEFRAME_OPTIONS,
  type ReportTimeframe,
} from '../lib/progressAnalytics';
import {
  getBrandVisualIdentity,
  type BrandBrain,
  type ContentQueueItem,
  type PerformanceReportRecord,
} from '../shared/marketingTypes';

interface ClientReportPrintModalProps {
  workspaceName: string;
  brands: BrandBrain[];
  queueItems: ContentQueueItem[];
  performanceReports: PerformanceReportRecord[];
  initialBrandFilter: string; // 'ALL' or brandName
  initialTimeframe: ReportTimeframe;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function ClientReportPrintModal({
  workspaceName,
  brands,
  queueItems,
  performanceReports,
  initialBrandFilter,
  initialTimeframe,
  onClose,
  onNotify,
}: ClientReportPrintModalProps) {
  const [brandFilter, setBrandFilter] = useState<string>(initialBrandFilter);
  const [timeframe, setTimeframe] = useState<ReportTimeframe>(initialTimeframe);
  const [includeChannels, setIncludeChannels] = useState(true);
  const [includeDeliverables, setIncludeDeliverables] = useState(true);
  const [includeAudits, setIncludeAudits] = useState(true);
  const [copiedWa, setCopiedWa] = useState(false);

  const selectedBrandObj = useMemo(
    () =>
      brandFilter === 'ALL'
        ? undefined
        : brands.find((b) => b.brandName.toLowerCase() === brandFilter.toLowerCase()),
    [brands, brandFilter]
  );

  const clientLabel =
    brandFilter === 'ALL' ? 'Seluruh Brand / Klien Studio' : selectedBrandObj?.brandName || brandFilter;
  const periodLabel = getTimeframeLabel(timeframe);

  const reportQueue = useMemo(() => {
    const items = filterQueueForReport(queueItems, brandFilter, timeframe);
    return [...items].sort((a, b) => {
      const da = a.publishedAt || a.scheduledFor || a.updatedAt;
      const db = b.publishedAt || b.scheduledFor || b.updatedAt;
      return db.localeCompare(da);
    });
  }, [queueItems, brandFilter, timeframe]);

  const reportAudits = useMemo(
    () => filterReportsForScope(performanceReports, brandFilter, timeframe),
    [performanceReports, brandFilter, timeframe]
  );

  const kpi = useMemo(
    () => computeKpiSummary(reportQueue, reportAudits),
    [reportQueue, reportAudits]
  );

  const channels = useMemo(() => computeChannelBreakdown(reportQueue), [reportQueue]);

  const autoNote = useMemo(
    () =>
      buildAutoExecutiveNote({
        clientLabel,
        periodLabel,
        kpi,
        topChannel: channels[0]?.channel,
        latestAudit: reportAudits[0],
      }),
    [clientLabel, periodLabel, kpi, channels, reportAudits]
  );

  const [executiveNote, setExecutiveNote] = useState<string>(autoNote);

  useEffect(() => {
    setExecutiveNote(autoNote);
  }, [autoNote]);

  const brandVisual = selectedBrandObj ? getBrandVisualIdentity(selectedBrandObj) : null;
  const reportAccentHex = brandVisual?.accentColor || '#1A7A62';

  function handlePrintPdf() {
    window.print();
  }

  function handleCopyWhatsAppSummary() {
    const text = formatClientReportForWhatsApp({
      workspaceName,
      clientLabel,
      periodLabel,
      executiveNote,
      kpi,
      deliverables: reportQueue,
      audits: reportAudits,
    });
    navigator.clipboard?.writeText(text);
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2000);
    onNotify(`Ringkasan laporan klien "${clientLabel}" disalin ke clipboard (siap kirim WhatsApp).`);
  }

  const printedDateText = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div
      className="production-brief-print-root fixed inset-0 z-50 bg-[#162A47]/65 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau dan Cetak Laporan PDF Klien"
    >
      <div className="production-brief-sheet bg-white border border-[#E6DFD5] rounded-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Modal Header (Hidden on Print) */}
        <div className="no-print bg-[#162A47] px-5 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#5EEAD4]">
              <FileText className="w-3.5 h-3.5" />
              <span>Laporan Eksekutif Klien · Format A4 Siap Kirim</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5 truncate">
              Laporan Performa &amp; Progres — {clientLabel}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyWhatsAppSummary}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
            >
              {copiedWa ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedWa ? 'Tersalin untuk WA!' : 'Salin Ringkasan WA'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / Simpan PDF (A4)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Laporan PDF"
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* Report Configuration Controls (Hidden on Print) */}
        <div className="no-print px-5 py-3.5 bg-[#FAF6F0] border-b border-[#E6DFD5] space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Pilih Brand untuk Laporan"
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className="h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              >
                <option value="ALL">Seluruh Brand / Klien Studio</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.brandName}>
                    {b.brandName}
                  </option>
                ))}
              </select>

              <select
                aria-label="Pilih Periode Laporan"
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as ReportTimeframe)}
                className="h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              >
                {REPORT_TIMEFRAME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#334155]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeChannels}
                  onChange={(e) => setIncludeChannels(e.target.checked)}
                  className="accent-[#1A7A62]"
                />
                <span>Distribusi Kanal</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDeliverables}
                  onChange={(e) => setIncludeDeliverables(e.target.checked)}
                  className="accent-[#1A7A62]"
                />
                <span>Daftar Konten</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAudits}
                  onChange={(e) => setIncludeAudits(e.target.checked)}
                  className="accent-[#1A7A62]"
                />
                <span>Audit Performa AI</span>
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="client-exec-note"
              className="block text-[11px] font-semibold text-[#475569] mb-1"
            >
              Catatan Eksekutif untuk Klien (dapat diedit sebelum cetak PDF / salin WA)
            </label>
            <textarea
              id="client-exec-note"
              rows={2}
              value={executiveNote}
              onChange={(e) => setExecutiveNote(e.target.value)}
              className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            />
          </div>
        </div>

        {/* Printable A4 Executive Document Body */}
        <div className="production-brief-body flex-1 overflow-y-auto p-6 sm:p-8 bg-white space-y-6">
          {/* Document Masthead */}
          <header className="pb-5 border-b-2 border-[#162A47] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block w-7 h-1.5 rounded-full"
                  style={{ backgroundColor: reportAccentHex }}
                />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                  {workspaceName} · Laporan Performa &amp; Progres Konten
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#162A47]">
                {clientLabel}
              </h1>
              {selectedBrandObj?.industryNiche && (
                <p className="text-xs text-[#475569]">{selectedBrandObj.industryNiche}</p>
              )}
            </div>

            <div className="sm:text-right text-xs text-[#475569] space-y-0.5 shrink-0">
              <div>
                Periode Laporan:{' '}
                <strong className="text-[#162A47]">{periodLabel}</strong>
              </div>
              <div>Tanggal Cetak: {printedDateText}</div>
              {selectedBrandObj?.visualIdentity?.watermarkHandle && (
                <div className="font-mono text-[11px] text-[#1A7A62]">
                  {selectedBrandObj.visualIdentity.watermarkHandle}
                </div>
              )}
            </div>
          </header>

          {/* Executive Summary Note */}
          {executiveNote.trim() && (
            <section className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-1.5 break-inside-avoid">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#162A47]">
                Ringkasan Eksekutif &amp; Catatan Strategis
              </h2>
              <p className="text-sm text-[#1E293B] leading-relaxed whitespace-pre-line">
                {executiveNote}
              </p>
            </section>
          )}

          {/* 4-Column KPI Summary Bar */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 break-inside-avoid">
            <div className="p-3.5 border border-[#E6DFD5] rounded-xl">
              <div className="text-[11px] font-semibold text-[#64748B]">Total Deliverables</div>
              <div className="font-mono text-2xl font-bold text-[#162A47] mt-1 tabular-nums">
                {kpi.totalItems}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                Visual siap: {kpi.readyVisualCount}/{kpi.totalItems}
              </div>
            </div>
            <div className="p-3.5 border border-[#E6DFD5] rounded-xl">
              <div className="text-[11px] font-semibold text-[#64748B]">Konten Terbit</div>
              <div className="font-mono text-2xl font-bold text-[#1A7A62] mt-1 tabular-nums">
                {kpi.publishedCount}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                {kpi.publishPct}% sudah tayang
              </div>
            </div>
            <div className="p-3.5 border border-[#E6DFD5] rounded-xl">
              <div className="text-[11px] font-semibold text-[#64748B]">Siap &amp; Terjadwal</div>
              <div className="font-mono text-2xl font-bold text-[#D26D14] mt-1 tabular-nums">
                {kpi.approvedCount + kpi.scheduledCount}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                Dalam produksi: {kpi.draftCount + kpi.inProductionCount}
              </div>
            </div>
            <div className="p-3.5 border border-[#E6DFD5] rounded-xl">
              <div className="text-[11px] font-semibold text-[#64748B]">Penyelesaian Produksi</div>
              <div className="font-mono text-2xl font-bold text-[#162A47] mt-1 tabular-nums">
                {kpi.completionPct}%
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                Audit AI tercatat: {kpi.auditReportsCount}
              </div>
            </div>
          </section>

          {/* Channel Breakdown */}
          {includeChannels && channels.length > 0 && (
            <section className="space-y-3 break-inside-avoid">
              <h2 className="text-sm font-bold text-[#162A47] pb-1.5 border-b border-[#E6DFD5]">
                Distribusi Kanal Publikasi
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {channels.map((ch) => (
                  <div key={ch.channel} className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-semibold text-[#162A47]">{ch.channel}</span>
                      <span className="font-mono text-[11px] text-[#475569] tabular-nums">
                        {ch.total} item · {ch.published} terbit ({ch.sharePct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#F1EAE0] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#162A47] rounded-full"
                        style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Content Deliverables Table */}
          {includeDeliverables && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between pb-1.5 border-b border-[#E6DFD5]">
                <h2 className="text-sm font-bold text-[#162A47]">
                  Daftar Deliverables Konten ({reportQueue.length})
                </h2>
                <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                  Urut tanggal terbaru
                </span>
              </div>

              {reportQueue.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4">
                  Tidak ada item konten tercatat untuk periode dan filter brand ini.
                </p>
              ) : (
                <div className="border border-[#E6DFD5] rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF6F0] border-b border-[#E6DFD5] text-[#475569]">
                        <th className="py-2 px-3 font-semibold w-24">Tanggal</th>
                        {brandFilter === 'ALL' && (
                          <th className="py-2 px-3 font-semibold">Brand</th>
                        )}
                        <th className="py-2 px-3 font-semibold">Judul &amp; Aset</th>
                        <th className="py-2 px-3 font-semibold">Kanal / Format</th>
                        <th className="py-2 px-3 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DFD5]">
                      {reportQueue.map((item) => {
                        const dateStr =
                          (item.publishedAt || item.scheduledFor || item.updatedAt || '').slice(
                            0,
                            10
                          ) || '—';
                        return (
                          <tr key={item.id} className="break-inside-avoid">
                            <td className="py-2.5 px-3 font-mono text-[11px] text-[#475569] tabular-nums whitespace-nowrap align-top">
                              {dateStr}
                            </td>
                            {brandFilter === 'ALL' && (
                              <td className="py-2.5 px-3 font-semibold text-[#162A47] whitespace-nowrap align-top">
                                {item.brandName}
                              </td>
                            )}
                            <td className="py-2.5 px-3 align-top">
                              <div className="font-semibold text-[#162A47] leading-snug">
                                {item.title}
                              </div>
                              {item.publishedUrl && (
                                <div className="font-mono text-[10px] text-[#1A7A62] break-all mt-0.5">
                                  {item.publishedUrl}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-[#475569] align-top">
                              <div>{item.channel}</div>
                              <div className="text-[11px] text-[#64748B]">{item.contentType}</div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold whitespace-nowrap align-top">
                              <span
                                className={
                                  item.status === 'Published'
                                    ? 'text-[#1A7A62]'
                                    : item.status === 'Scheduled' || item.status === 'Approved'
                                    ? 'text-[#D26D14]'
                                    : 'text-[#64748B]'
                                }
                              >
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Post-Publish Lab, Paid Ads & Brand Consistency Audit Highlights */}
          {includeAudits && reportAudits.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between pb-1.5 border-b border-[#E6DFD5]">
                <h2 className="text-sm font-bold text-[#162A47]">
                  Audit Konsistensi Brand, Performa &amp; Rekomendasi Periode Berikutnya (
                  {reportAudits.length})
                </h2>
              </div>

              <div className="space-y-4">
                {reportAudits.slice(0, 4).map((rep) => {
                  const bc =
                    rep.mode === 'brand-consistency' ? rep.brandConsistencyAudit : undefined;
                  return (
                    <article
                      key={rep.id}
                      className="p-4 border border-[#E6DFD5] rounded-xl space-y-2.5 break-inside-avoid"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#F1EAE0]">
                        <div>
                          <div className="text-[11px] text-[#64748B]">
                            <strong className="text-[#162A47]">{rep.brandName}</strong> ·{' '}
                            {rep.mode === 'brand-consistency'
                              ? 'Evaluasi Konsistensi Brand'
                              : rep.mode === 'organic'
                                ? 'Audit Organik Post-Publish'
                                : 'Audit Paid Ads'}{' '}
                            · {rep.channel}
                          </div>
                          <h3 className="text-sm font-bold text-[#162A47] mt-0.5">{rep.title}</h3>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#1A7A62] tabular-nums">
                          {bc
                            ? `Skor ${bc.overallConsistencyScore}/100 · ${bc.healthStatus}`
                            : rep.analysis.overallHealth}
                        </span>
                      </div>

                      {rep.metricsSummary && (
                        <div className="font-mono text-[11px] text-[#475569] bg-[#FAF6F0] px-3 py-1.5 rounded-lg tabular-nums">
                          {rep.metricsSummary}
                        </div>
                      )}

                      <p className="text-xs text-[#334155] leading-relaxed">
                        {rep.analysis.executiveSummary}
                      </p>

                      {bc && (
                        <div className="space-y-2.5 pt-1">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {[
                              {
                                label: 'Campaign vs Eksekusi',
                                score: bc.fourPillars.campaignVsExecution.score,
                                status: bc.fourPillars.campaignVsExecution.status,
                              },
                              {
                                label: 'VP, Tone & Etika',
                                score: bc.fourPillars.valuePropositionAndEthics.score,
                                status: bc.fourPillars.valuePropositionAndEthics.status,
                              },
                              {
                                label: 'Poster & Silent Selling',
                                score: bc.fourPillars.posterAndSilentSelling.score,
                                status: bc.fourPillars.posterAndSilentSelling.status,
                              },
                              {
                                label: 'Visual & Grid Feed',
                                score: bc.fourPillars.visualIdentityAndGridFeed.score,
                                status: bc.fourPillars.visualIdentityAndGridFeed.status,
                              },
                            ].map((p) => (
                              <div
                                key={p.label}
                                className="rounded-lg border border-[#EAE2D6] bg-[#FAF6F0]/70 px-2.5 py-2"
                              >
                                <div className="text-[10px] font-semibold text-[#64748B]">
                                  {p.label}
                                </div>
                                <div className="mt-0.5 font-mono text-sm font-bold text-[#162A47] tabular-nums">
                                  {p.score}/100
                                </div>
                                <div className="text-[10px] font-semibold text-[#1A7A62]">
                                  {p.status}
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="rounded-lg border border-[#EAE2D6] px-3 py-2 text-[11px] text-[#334155]">
                            <strong className="text-[#162A47]">Verifikasi Visual &amp; Feed:</strong>{' '}
                            {bc.visualIdentityCheck.gridFeedHarmonyVerdict}
                          </div>

                          {bc.driftFindings.length > 0 && (
                            <div className="space-y-1">
                              <div className="text-[11px] font-bold text-[#162A47]">
                                Temuan Brand Drift Utama:
                              </div>
                              <ul className="space-y-1 text-[11px] text-[#334155]">
                                {bc.driftFindings.slice(0, 3).map((finding, idx) => (
                                  <li key={idx} className="leading-snug">
                                    <strong className="text-[#162A47]">
                                      [{finding.severity}] {finding.area}:
                                    </strong>{' '}
                                    {finding.observedExecution}{' '}
                                    <span className="text-[#145C49] font-medium">
                                      → {finding.correctiveAction}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {rep.analysis.priorityActionPlan.length > 0 && (
                        <div className="pt-1.5">
                          <div className="text-[11px] font-bold text-[#162A47] mb-1">
                            Rencana Optimasi &amp; Koreksi Prioritas:
                          </div>
                          <ol className="space-y-1 text-xs text-[#334155]">
                            {rep.analysis.priorityActionPlan.slice(0, 3).map((step, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="font-mono text-[11px] font-semibold text-[#D26D14] tabular-nums">
                                  0{i + 1}
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Footer Sign-off */}
          <footer className="pt-4 border-t border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] break-inside-avoid">
            <span>
              Disiapkan oleh <strong className="text-[#162A47]">{workspaceName}</strong>
            </span>
            <span className="font-mono tabular-nums">
              {clientLabel} · {periodLabel}
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
