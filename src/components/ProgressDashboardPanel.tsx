import {
  ArrowUpRight,
  BarChart3,
  FileText,
  Printer,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  computeBrandProgressMatrix,
  computeChannelBreakdown,
  computeKpiSummary,
  computeWeeklyCadence,
  filterQueueForReport,
  filterReportsForScope,
  REPORT_TIMEFRAME_OPTIONS,
  type ReportTimeframe,
} from '../lib/progressAnalytics';
import type {
  BrandBrain,
  ContentQueueItem,
  PerformanceReportRecord,
} from '../shared/marketingTypes';

interface ProgressDashboardPanelProps {
  brands: BrandBrain[];
  queueItems: ContentQueueItem[];
  performanceReports: PerformanceReportRecord[];
  selectedBrandFilter: string; // 'ALL' or brandName
  onChangeBrandFilter: (brandFilter: string) => void;
  timeframe: ReportTimeframe;
  onChangeTimeframe: (tf: ReportTimeframe) => void;
  canEdit: boolean;
  onOpenPrintReport: (brandNameFilter: string) => void;
  onInspectAuditReport: (report: PerformanceReportRecord) => void;
  onDeleteAuditReport: (reportId: string) => void;
  onGoToAuditLab: () => void;
  onGoToPeriodicBrandAudit?: () => void;
}

export function ProgressDashboardPanel({
  brands,
  queueItems,
  performanceReports,
  selectedBrandFilter,
  onChangeBrandFilter,
  timeframe,
  onChangeTimeframe,
  canEdit,
  onOpenPrintReport,
  onInspectAuditReport,
  onDeleteAuditReport,
  onGoToAuditLab,
  onGoToPeriodicBrandAudit,
}: ProgressDashboardPanelProps) {
  const filteredQueue = useMemo(
    () => filterQueueForReport(queueItems, selectedBrandFilter, timeframe),
    [queueItems, selectedBrandFilter, timeframe]
  );

  const filteredReports = useMemo(
    () => filterReportsForScope(performanceReports, selectedBrandFilter, timeframe),
    [performanceReports, selectedBrandFilter, timeframe]
  );

  const kpi = useMemo(
    () => computeKpiSummary(filteredQueue, filteredReports),
    [filteredQueue, filteredReports]
  );

  const weeklyCadence = useMemo(() => computeWeeklyCadence(filteredQueue, 6), [filteredQueue]);

  const channelBreakdown = useMemo(
    () => computeChannelBreakdown(filteredQueue),
    [filteredQueue]
  );

  const brandMatrix = useMemo(
    () => computeBrandProgressMatrix(brands, queueItems, performanceReports, timeframe),
    [brands, queueItems, performanceReports, timeframe]
  );

  const maxWeeklyVolume = useMemo(() => {
    let maxVal = 1;
    for (const b of weeklyCadence) {
      maxVal = Math.max(maxVal, b.published, b.scheduledOrReady, b.inProgress);
    }
    return maxVal;
  }, [weeklyCadence]);

  const hasAnyWeeklyData = weeklyCadence.some(
    (b) => b.published > 0 || b.scheduledOrReady > 0 || b.inProgress > 0
  );

  return (
    <div className="space-y-6">
      {/* Control Strip */}
      <div className="bg-white border border-[#E6DFD5] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[200px]">
            <label
              htmlFor="dash-brand-filter"
              className="block text-[11px] font-semibold text-[#64748B] mb-1"
            >
              Filter Klien / Brand
            </label>
            <select
              id="dash-brand-filter"
              value={selectedBrandFilter}
              onChange={(e) => onChangeBrandFilter(e.target.value)}
              className="w-full h-9 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            >
              <option value="ALL">Semua Brand / Klien ({brands.length})</option>
              {brands.map((b) => (
                <option key={b.id} value={b.brandName}>
                  {b.brandName}
                  {b.brandMode === 'personal'
                    ? ' · Personal'
                    : b.brandMode === 'community'
                    ? ' · Komunitas'
                    : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-[#64748B] mb-1">Rentang Periode</div>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
              {REPORT_TIMEFRAME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeTimeframe(opt.value)}
                  className={`px-2.5 h-7 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    timeframe === opt.value
                      ? 'bg-[#162A47] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onGoToPeriodicBrandAudit && (
            <button
              type="button"
              onClick={onGoToPeriodicBrandAudit}
              className="inline-flex items-center gap-2 h-10 px-4 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#FAF6F0] border border-[#162A47] rounded-lg whitespace-nowrap transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[#1A7A62]" />
              <span>Evaluasi Bulanan Brand</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenPrintReport(selectedBrandFilter)}
            className="inline-flex items-center gap-2 h-10 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Buat Laporan PDF Klien</span>
          </button>
        </div>
      </div>

      {/* 4-Metric Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#64748B]">Konten Terbit (Published)</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#1A7A62] tabular-nums">
              {kpi.publishedCount}
            </span>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {kpi.publishPct}% dari {kpi.totalItems}
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#64748B]">
            Visual siap:{' '}
            <span className="font-mono font-semibold text-[#162A47] tabular-nums">
              {kpi.readyVisualCount}/{kpi.totalItems}
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#64748B]">Siap &amp; Terjadwal</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#162A47] tabular-nums">
              {kpi.approvedCount + kpi.scheduledCount}
            </span>
            <span className="font-mono text-xs text-[#D26D14] tabular-nums">
              {kpi.scheduledCount} jadwal
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#64748B]">
            Approved:{' '}
            <span className="font-mono font-semibold text-[#162A47] tabular-nums">
              {kpi.approvedCount}
            </span>{' '}
            · Draft/Prod:{' '}
            <span className="font-mono font-semibold text-[#162A47] tabular-nums">
              {kpi.draftCount + kpi.inProductionCount}
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#64748B]">Penyelesaian Produksi</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#162A47] tabular-nums">
              {kpi.completionPct}%
            </span>
            <span className="text-xs text-[#64748B]">
              {selectedBrandFilter === 'ALL'
                ? `${kpi.activeBrandsCount} brand aktif`
                : selectedBrandFilter}
            </span>
          </div>
          <div className="mt-2.5 w-full h-1.5 bg-[#F1EAE0] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1A7A62] rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(0, kpi.completionPct))}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-xl p-4 sm:p-5">
          <div className="text-xs font-semibold text-[#64748B]">Audit Performa Cloud</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#D26D14] tabular-nums">
              {kpi.auditReportsCount}
            </span>
            <button
              type="button"
              onClick={onGoToAuditLab}
              className="text-xs font-semibold text-[#1A7A62] hover:underline whitespace-nowrap"
            >
              + Audit Baru
            </button>
          </div>
          <div className="mt-2 text-[11px] text-[#64748B]">
            Tersinkronisasi otomatis ke PDF klien
          </div>
        </div>
      </div>

      {/* Charts Row: Weekly Cadence + Channel Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 cols: Weekly Publishing Cadence */}
        <section className="lg:col-span-7 bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#162A47]">
                Ritme Publikasi &amp; Jadwal Mingguan
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Perbandingan konten terbit, terjadwal/siap, dan dalam produksi selama 6 pekan.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1A7A62]" />
                Terbit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#E87D1E]" />
                Siap/Jadwal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#CBD5E1]" />
                Draft/Prod
              </span>
            </div>
          </div>

          {!hasAnyWeeklyData ? (
            <div className="py-10 text-center border border-dashed border-[#DDD4C7] rounded-xl bg-[#FAF6F0]/60">
              <p className="text-xs font-semibold text-[#162A47]">
                Belum ada jadwal konten pada rentang 6 pekan ini
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                Jadwalkan konten di Content Queue atau ubah filter periode untuk melihat ritme mingguan.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 560 190"
                className="w-full min-w-[420px] h-auto"
                role="img"
                aria-label="Grafik ritme publikasi mingguan"
              >
                {/* Horizontal gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                  const y = 148 - ratio * 120;
                  const val = Math.round(maxWeeklyVolume * ratio);
                  return (
                    <g key={idx}>
                      <line
                        x1="34"
                        x2="546"
                        y1={y}
                        y2={y}
                        stroke="#EFE8DD"
                        strokeWidth="1"
                      />
                      <text
                        x="26"
                        y={y + 3.5}
                        textAnchor="end"
                        fill="#64748B"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {weeklyCadence.map((bucket, idx) => {
                  const groupX = 52 + idx * 82;
                  const barWidth = 16;
                  const hPub = Math.max(
                    bucket.published > 0 ? 4 : 0,
                    (bucket.published / maxWeeklyVolume) * 120
                  );
                  const hReady = Math.max(
                    bucket.scheduledOrReady > 0 ? 4 : 0,
                    (bucket.scheduledOrReady / maxWeeklyVolume) * 120
                  );
                  const hProg = Math.max(
                    bucket.inProgress > 0 ? 4 : 0,
                    (bucket.inProgress / maxWeeklyVolume) * 120
                  );

                  return (
                    <g key={bucket.key}>
                      {/* Published Bar */}
                      <rect
                        x={groupX}
                        y={148 - hPub}
                        width={barWidth}
                        height={hPub}
                        rx="3"
                        fill="#1A7A62"
                      >
                        <title>{`Pekan ${bucket.label}: ${bucket.published} Terbit`}</title>
                      </rect>
                      {bucket.published > 0 && (
                        <text
                          x={groupX + barWidth / 2}
                          y={144 - hPub}
                          textAnchor="middle"
                          fill="#1A7A62"
                          fontSize="9.5"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {bucket.published}
                        </text>
                      )}

                      {/* Scheduled / Approved Bar */}
                      <rect
                        x={groupX + barWidth + 4}
                        y={148 - hReady}
                        width={barWidth}
                        height={hReady}
                        rx="3"
                        fill="#E87D1E"
                      >
                        <title>{`Pekan ${bucket.label}: ${bucket.scheduledOrReady} Siap/Terjadwal`}</title>
                      </rect>
                      {bucket.scheduledOrReady > 0 && (
                        <text
                          x={groupX + barWidth + 4 + barWidth / 2}
                          y={144 - hReady}
                          textAnchor="middle"
                          fill="#D26D14"
                          fontSize="9.5"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {bucket.scheduledOrReady}
                        </text>
                      )}

                      {/* Draft / In Production Bar */}
                      <rect
                        x={groupX + (barWidth + 4) * 2}
                        y={148 - hProg}
                        width={barWidth}
                        height={hProg}
                        rx="3"
                        fill="#CBD5E1"
                      >
                        <title>{`Pekan ${bucket.label}: ${bucket.inProgress} Draft/Produksi`}</title>
                      </rect>

                      {/* Week label */}
                      <text
                        x={groupX + 28}
                        y="168"
                        textAnchor="middle"
                        fill="#475569"
                        fontSize="10.5"
                        fontWeight="600"
                        fontFamily="Public Sans, sans-serif"
                      >
                        {bucket.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* Right 5 cols: Channel Distribution */}
        <section className="lg:col-span-5 bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-[#162A47]">Distribusi Kanal Konten</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Porsi konten aktif per platform sesuai filter klien &amp; periode.
            </p>
          </div>

          {channelBreakdown.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[#DDD4C7] rounded-xl bg-[#FAF6F0]/60">
              <p className="text-xs font-semibold text-[#162A47]">Belum ada data kanal</p>
              <p className="text-xs text-[#64748B] mt-1">
                Tambahkan konten ke Content Queue untuk melihat proporsi distribusi kanal.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {channelBreakdown.slice(0, 6).map((row) => (
                <div key={row.channel} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#162A47] truncate">{row.channel}</span>
                    <span className="font-mono text-[11px] text-[#475569] tabular-nums shrink-0">
                      {row.total} konten · {row.published} terbit ({row.sharePct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#F1EAE0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#162A47] rounded-full"
                      style={{ width: `${Math.max(4, row.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Cross-Brand Client Deliverables Matrix */}
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#162A47]">
              Matriks Progres Lintas Klien &amp; Brand
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Klik &ldquo;Laporan PDF&rdquo; pada baris klien mana saja untuk langsung mencetak laporan siap kirim.
            </p>
          </div>
          <span className="font-mono text-xs text-[#64748B] tabular-nums">
            {brandMatrix.length} Brand / Klien
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF6F0] border-b border-[#E6DFD5] text-[#475569]">
                <th className="py-2.5 px-4 font-semibold">Brand / Klien</th>
                <th className="py-2.5 px-3 font-semibold text-right">Draft / Prod</th>
                <th className="py-2.5 px-3 font-semibold text-right">Siap / Jadwal</th>
                <th className="py-2.5 px-3 font-semibold text-right">Terbit</th>
                <th className="py-2.5 px-4 font-semibold">Penyelesaian</th>
                <th className="py-2.5 px-3 font-semibold">Kanal Utama</th>
                <th className="py-2.5 px-3 font-semibold text-right">Audit AI</th>
                <th className="py-2.5 px-4 font-semibold text-right">Laporan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD5]">
              {brandMatrix.map((row) => (
                <tr key={row.brandId} className="hover:bg-[#FAF6F0]/60 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#162A47]">{row.brandName}</div>
                    <div className="text-[11px] text-[#64748B] truncate max-w-[220px]">
                      {row.brandMode === 'personal'
                        ? 'Personal Brand · '
                        : row.brandMode === 'community'
                        ? 'Komunitas · '
                        : ''}
                      {row.industryNiche}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#475569]">
                    {row.pendingCount}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#D26D14]">
                    {row.readyCount}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#1A7A62]">
                    {row.publishedCount}
                  </td>
                  <td className="py-3 px-4 min-w-[140px]">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-[#F1EAE0] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1A7A62] rounded-full"
                          style={{ width: `${row.completionPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#162A47] tabular-nums w-9 text-right">
                        {row.completionPct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-[#475569] whitespace-nowrap">{row.topChannel}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#162A47]">
                    {row.auditCount}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenPrintReport(row.brandName)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#162A47] hover:text-white border border-[#DDD4C7] rounded-lg transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Laporan PDF</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Synced Post-Publish Lab & Paid Ads Audit History */}
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#162A47]">
              Riwayat Audit Post-Publish Lab &amp; Paid Ads (Tersinkronisasi Cloud)
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Setiap audit AI yang disimpan otomatis muncul di seluruh perangkat, Mode Tim, dan dapat dilampirkan di Laporan PDF Klien.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToAuditLab}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Buat Audit Baru</span>
          </button>
        </div>

        {filteredReports.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-bold text-[#162A47]">
              Belum ada riwayat audit performa untuk filter ini
            </p>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Jalankan audit di tab Post-Publish Lab (Organik Kreator) atau Paid Ads Funnel — hasilnya otomatis tersimpan di Cloud dan ikut tercetak pada laporan klien.
            </p>
            <button
              type="button"
              onClick={onGoToAuditLab}
              className="mt-2 inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg"
            >
              <span>Buka Post-Publish Lab AI</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E6DFD5]">
            {filteredReports.map((rep) => {
              const dateText = new Date(rep.createdAt).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });
              return (
                <div
                  key={rep.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-[#FAF6F0]/60 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] text-[#64748B] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="font-mono tabular-nums">{dateText}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bold text-[#162A47]">{rep.brandName}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          rep.mode === 'brand-consistency'
                            ? 'text-[#162A47]'
                            : rep.mode === 'organic'
                              ? 'text-[#1A7A62]'
                              : 'text-[#D26D14]'
                        }`}
                      >
                        {rep.mode === 'brand-consistency'
                          ? 'Evaluasi Konsistensi Brand'
                          : rep.mode === 'organic'
                            ? 'Organik Post-Publish'
                            : 'Paid Ads Funnel'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{rep.channel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#162A47]">
                        {rep.mode === 'brand-consistency' && rep.brandConsistencyAudit
                          ? `Skor ${rep.brandConsistencyAudit.overallConsistencyScore}/100 · ${rep.brandConsistencyAudit.healthStatus}`
                          : rep.analysis.overallHealth}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#162A47] truncate">{rep.title}</h3>
                    <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                      {rep.analysis.executiveSummary}
                    </p>
                    {rep.metricsSummary && (
                      <div className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {rep.metricsSummary}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInspectAuditReport(rep)}
                      className="inline-flex items-center gap-1 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                    >
                      <span>Buka Detail</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onDeleteAuditReport(rep.id)}
                        aria-label={`Hapus audit ${rep.title}`}
                        className="inline-flex items-center justify-center w-8 h-8 text-[#64748B] hover:text-[#DF5B42] hover:bg-[#FFF1EE] border border-[#E6DFD5] rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
