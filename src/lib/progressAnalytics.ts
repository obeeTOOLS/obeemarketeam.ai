import type {
  BrandBrain,
  ContentQueueItem,
  PerformanceReportRecord,
} from '../shared/marketingTypes';

export type ReportTimeframe = '7d' | '30d' | 'this-month' | 'all';

export const REPORT_TIMEFRAME_OPTIONS: Array<{ value: ReportTimeframe; label: string }> = [
  { value: '7d', label: '7 Hari Terakhir' },
  { value: '30d', label: '30 Hari Terakhir' },
  { value: 'this-month', label: 'Bulan Ini' },
  { value: 'all', label: 'Semua Waktu' },
];

export function getTimeframeLabel(tf: ReportTimeframe): string {
  const now = new Date();
  if (tf === 'this-month') {
    return now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  }
  return REPORT_TIMEFRAME_OPTIONS.find((o) => o.value === tf)?.label ?? 'Semua Waktu';
}

export function getQueueItemEffectiveDate(item: ContentQueueItem): Date | null {
  const raw = item.publishedAt || item.scheduledFor || item.updatedAt;
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isDateInTimeframe(date: Date | null, timeframe: ReportTimeframe): boolean {
  if (timeframe === 'all') return true;
  if (!date) return false;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (timeframe === 'this-month') {
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }

  const days = timeframe === '7d' ? 7 : 30;
  const lowerBound = new Date(startOfToday.getTime() - (days - 1) * 86_400_000);
  // Allow upcoming scheduled content inside the same forward window so scheduled deliverables appear
  const upperBound = new Date(startOfToday.getTime() + days * 86_400_000);
  return date.getTime() >= lowerBound.getTime() && date.getTime() <= upperBound.getTime();
}

export function filterQueueForReport(
  items: ContentQueueItem[],
  brandNameFilter: string, // 'ALL' or exact brandName
  timeframe: ReportTimeframe
): ContentQueueItem[] {
  const targetBrand = brandNameFilter === 'ALL' ? null : brandNameFilter.toLowerCase();
  return items.filter((item) => {
    if (targetBrand && item.brandName.toLowerCase() !== targetBrand) {
      return false;
    }
    return isDateInTimeframe(getQueueItemEffectiveDate(item), timeframe);
  });
}

export function filterReportsForScope(
  reports: PerformanceReportRecord[],
  brandNameFilter: string,
  timeframe: ReportTimeframe
): PerformanceReportRecord[] {
  const targetBrand = brandNameFilter === 'ALL' ? null : brandNameFilter.toLowerCase();
  return reports.filter((rep) => {
    if (targetBrand && rep.brandName.toLowerCase() !== targetBrand) {
      return false;
    }
    if (timeframe === 'all') return true;
    const d = new Date(rep.createdAt);
    return Number.isNaN(d.getTime()) ? false : isDateInTimeframe(d, timeframe);
  });
}

export interface ProgressKpiSummary {
  totalItems: number;
  draftCount: number;
  inProductionCount: number;
  approvedCount: number;
  scheduledCount: number;
  publishedCount: number;
  readyVisualCount: number;
  completionPct: number;
  publishPct: number;
  activeBrandsCount: number;
  auditReportsCount: number;
}

export function computeKpiSummary(
  items: ContentQueueItem[],
  reports: PerformanceReportRecord[]
): ProgressKpiSummary {
  let draftCount = 0;
  let inProductionCount = 0;
  let approvedCount = 0;
  let scheduledCount = 0;
  let publishedCount = 0;
  let readyVisualCount = 0;
  const brandSet = new Set<string>();

  for (const item of items) {
    brandSet.add(item.brandName.toLowerCase());
    if (item.status === 'Draft') draftCount += 1;
    else if (item.status === 'In Production') inProductionCount += 1;
    else if (item.status === 'Approved') approvedCount += 1;
    else if (item.status === 'Scheduled') scheduledCount += 1;
    else if (item.status === 'Published') publishedCount += 1;

    if (item.imageUrl || (item.carouselImageUrls && item.carouselImageUrls.length > 0)) {
      readyVisualCount += 1;
    }
  }

  const totalItems = items.length;
  const finishedProduction = approvedCount + scheduledCount + publishedCount;
  const completionPct = totalItems > 0 ? Math.round((finishedProduction / totalItems) * 100) : 0;
  const publishPct = totalItems > 0 ? Math.round((publishedCount / totalItems) * 100) : 0;

  return {
    totalItems,
    draftCount,
    inProductionCount,
    approvedCount,
    scheduledCount,
    publishedCount,
    readyVisualCount,
    completionPct,
    publishPct,
    activeBrandsCount: brandSet.size,
    auditReportsCount: reports.length,
  };
}

export interface ChannelBreakdownRow {
  channel: string;
  total: number;
  published: number;
  scheduledOrApproved: number;
  sharePct: number;
}

export function computeChannelBreakdown(items: ContentQueueItem[]): ChannelBreakdownRow[] {
  const map = new Map<string, { total: number; published: number; scheduledOrApproved: number }>();
  for (const item of items) {
    const key = item.channel.trim() || 'Lainnya';
    const curr = map.get(key) ?? { total: 0, published: 0, scheduledOrApproved: 0 };
    curr.total += 1;
    if (item.status === 'Published') curr.published += 1;
    else if (item.status === 'Scheduled' || item.status === 'Approved') {
      curr.scheduledOrApproved += 1;
    }
    map.set(key, curr);
  }
  const grandTotal = items.length;
  return Array.from(map.entries())
    .map(([channel, counts]) => ({
      channel,
      total: counts.total,
      published: counts.published,
      scheduledOrApproved: counts.scheduledOrApproved,
      sharePct: grandTotal > 0 ? Math.round((counts.total / grandTotal) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export interface WeeklyCadenceBucket {
  key: string;
  label: string;
  published: number;
  scheduledOrReady: number;
  inProgress: number;
}

export function computeWeeklyCadence(items: ContentQueueItem[], weeks = 6): WeeklyCadenceBucket[] {
  const now = new Date();
  // Anchor Monday of current week
  const dayOfWeek = (now.getDay() + 6) % 7;
  const currentMonday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - dayOfWeek
  );

  // Include last (weeks - 2) weeks, current week, and next week so upcoming scheduled work is visible
  const buckets: Array<WeeklyCadenceBucket & { startMs: number; endMs: number }> = [];
  for (let offset = -(weeks - 2); offset <= 1; offset += 1) {
    const start = new Date(currentMonday.getTime() + offset * 7 * 86_400_000);
    const end = new Date(start.getTime() + 7 * 86_400_000);
    const label = start.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
    buckets.push({
      key: `${start.getFullYear()}-${start.getMonth() + 1}-${start.getDate()}`,
      label,
      published: 0,
      scheduledOrReady: 0,
      inProgress: 0,
      startMs: start.getTime(),
      endMs: end.getTime(),
    });
  }

  for (const item of items) {
    const d = getQueueItemEffectiveDate(item);
    if (!d) continue;
    const ms = d.getTime();
    const bucket = buckets.find((b) => ms >= b.startMs && ms < b.endMs);
    if (!bucket) continue;
    if (item.status === 'Published') bucket.published += 1;
    else if (item.status === 'Scheduled' || item.status === 'Approved') {
      bucket.scheduledOrReady += 1;
    } else {
      bucket.inProgress += 1;
    }
  }

  return buckets.map(({ key, label, published, scheduledOrReady, inProgress }) => ({
    key,
    label,
    published,
    scheduledOrReady,
    inProgress,
  }));
}

export interface BrandProgressRow {
  brandId: string;
  brandName: string;
  brandMode: 'business' | 'personal' | 'community';
  industryNiche: string;
  total: number;
  pendingCount: number; // Draft + In Production
  readyCount: number; // Approved + Scheduled
  publishedCount: number;
  completionPct: number;
  topChannel: string;
  auditCount: number;
}

export function computeBrandProgressMatrix(
  brands: BrandBrain[],
  items: ContentQueueItem[],
  reports: PerformanceReportRecord[],
  timeframe: ReportTimeframe
): BrandProgressRow[] {
  const datedItems = filterQueueForReport(items, 'ALL', timeframe);
  const datedReports = filterReportsForScope(reports, 'ALL', timeframe);

  const rows: BrandProgressRow[] = brands.map((brand) => {
    const key = brand.brandName.toLowerCase();
    const brandItems = datedItems.filter((it) => it.brandName.toLowerCase() === key);
    const brandReports = datedReports.filter(
      (rep) => rep.brandId === brand.id || rep.brandName.toLowerCase() === key
    );

    const pendingCount = brandItems.filter(
      (it) => it.status === 'Draft' || it.status === 'In Production'
    ).length;
    const readyCount = brandItems.filter(
      (it) => it.status === 'Approved' || it.status === 'Scheduled'
    ).length;
    const publishedCount = brandItems.filter((it) => it.status === 'Published').length;
    const total = brandItems.length;
    const completionPct =
      total > 0 ? Math.round(((readyCount + publishedCount) / total) * 100) : 0;

    const channels = computeChannelBreakdown(brandItems);
    const topChannel = channels[0]?.channel ?? '—';

    return {
      brandId: brand.id,
      brandName: brand.brandName,
      brandMode:
        brand.brandMode === 'personal'
          ? 'personal'
          : brand.brandMode === 'community'
            ? 'community'
            : 'business',
      industryNiche: brand.industryNiche,
      total,
      pendingCount,
      readyCount,
      publishedCount,
      completionPct,
      topChannel,
      auditCount: brandReports.length,
    };
  });

  // Include any ad-hoc brand names found in queueItems that aren't in current BrandBrain list
  const knownNames = new Set(brands.map((b) => b.brandName.toLowerCase()));
  const extraNames = new Set<string>();
  for (const item of datedItems) {
    if (!knownNames.has(item.brandName.toLowerCase())) {
      extraNames.add(item.brandName);
    }
  }
  for (const extraName of extraNames) {
    const key = extraName.toLowerCase();
    const brandItems = datedItems.filter((it) => it.brandName.toLowerCase() === key);
    const brandReports = datedReports.filter((rep) => rep.brandName.toLowerCase() === key);
    const pendingCount = brandItems.filter(
      (it) => it.status === 'Draft' || it.status === 'In Production'
    ).length;
    const readyCount = brandItems.filter(
      (it) => it.status === 'Approved' || it.status === 'Scheduled'
    ).length;
    const publishedCount = brandItems.filter((it) => it.status === 'Published').length;
    const total = brandItems.length;
    const completionPct =
      total > 0 ? Math.round(((readyCount + publishedCount) / total) * 100) : 0;
    const channels = computeChannelBreakdown(brandItems);
    rows.push({
      brandId: `extra_${key}`,
      brandName: extraName,
      brandMode: 'business',
      industryNiche: 'Klien Tambahan',
      total,
      pendingCount,
      readyCount,
      publishedCount,
      completionPct,
      topChannel: channels[0]?.channel ?? '—',
      auditCount: brandReports.length,
    });
  }

  return rows.sort((a, b) => b.total - a.total || b.publishedCount - a.publishedCount);
}

export function buildAutoExecutiveNote(params: {
  clientLabel: string;
  periodLabel: string;
  kpi: ProgressKpiSummary;
  topChannel?: string;
  latestAudit?: PerformanceReportRecord;
}): string {
  const { clientLabel, periodLabel, kpi, topChannel, latestAudit } = params;
  if (kpi.totalItems === 0 && !latestAudit) {
    return `Pada periode ${periodLabel}, belum ada konten atau audit performa yang tercatat untuk ${clientLabel}. Tim siap menyusun kalender editorial dan jadwal publikasi sprint berikutnya.`;
  }

  const parts: string[] = [];
  parts.push(
    `Selama periode ${periodLabel} untuk ${clientLabel}, tercatat ${kpi.totalItems} item konten dengan ${kpi.publishedCount} konten sudah tayang (Published) dan ${kpi.approvedCount + kpi.scheduledCount} konten siap/terjadwal (tingkat penyelesaian produksi ${kpi.completionPct}%).`
  );
  if (topChannel && topChannel !== '—') {
    parts.push(`Fokus distribusi utama periode ini berada di kanal ${topChannel}.`);
  }
  if (latestAudit) {
    if (latestAudit.mode === 'brand-consistency' && latestAudit.brandConsistencyAudit) {
      const bc = latestAudit.brandConsistencyAudit;
      parts.push(
        `Evaluasi konsistensi Brand Brain terbaru (${bc.periodLabel}) mencatat skor ${bc.overallConsistencyScore}/100 (${bc.healthStatus}) dengan fokus koreksi utama: ${bc.nextPeriodActionPlan[0]?.action || bc.executiveSummary}`
      );
    } else {
      parts.push(
        `Berdasarkan audit performa terbaru (${latestAudit.channel} · ${latestAudit.analysis.overallHealth}), fokus optimasi sprint berikutnya adalah: ${latestAudit.analysis.priorityActionPlan[0] || latestAudit.analysis.executiveSummary}`
      );
    }
  }
  return parts.join(' ');
}

export function formatClientReportForWhatsApp(params: {
  workspaceName: string;
  clientLabel: string;
  periodLabel: string;
  executiveNote: string;
  kpi: ProgressKpiSummary;
  deliverables: ContentQueueItem[];
  audits: PerformanceReportRecord[];
}): string {
  const { workspaceName, clientLabel, periodLabel, executiveNote, kpi, deliverables, audits } =
    params;

  const lines: string[] = [
    `*LAPORAN PROGRES & PERFORMA KONTEN*`,
    `Klien / Brand: *${clientLabel}*`,
    `Periode: ${periodLabel}`,
    `Disiapkan oleh: ${workspaceName}`,
    '',
    `*Ringkasan Eksekutif*`,
    executiveNote.trim(),
    '',
    `*Capaian Produksi*`,
    `• Total Konten: ${kpi.totalItems}`,
    `• Sudah Tayang (Published): ${kpi.publishedCount}`,
    `• Siap & Terjadwal: ${kpi.approvedCount + kpi.scheduledCount}`,
    `• Dalam Produksi / Draft: ${kpi.draftCount + kpi.inProductionCount}`,
    `• Penyelesaian Produksi: ${kpi.completionPct}%`,
  ];

  const publishedOrScheduled = deliverables
    .filter((it) => it.status === 'Published' || it.status === 'Scheduled' || it.status === 'Approved')
    .slice(0, 12);

  if (publishedOrScheduled.length > 0) {
    lines.push('', `*Daftar Konten Utama (${publishedOrScheduled.length})*`);
    publishedOrScheduled.forEach((it, idx) => {
      const dateStr = (it.publishedAt || it.scheduledFor || '').slice(0, 10) || 'Terjadwal';
      const urlSuffix = it.publishedUrl ? ` — ${it.publishedUrl}` : '';
      lines.push(`${idx + 1}. [${it.status} · ${dateStr}] ${it.title} (${it.channel})${urlSuffix}`);
    });
  }

  const brandAudit = audits.find(
    (rep) => rep.mode === 'brand-consistency' && rep.brandConsistencyAudit
  );
  if (brandAudit?.brandConsistencyAudit) {
    const bc = brandAudit.brandConsistencyAudit;
    lines.push(
      '',
      `*Evaluasi Konsistensi Brand (${bc.periodLabel})*`,
      `• Skor Konsistensi: *${bc.overallConsistencyScore}/100* (${bc.healthStatus})`,
      `• 4 Pilar: Campaign ${bc.fourPillars.campaignVsExecution.score} · VP & Etika ${bc.fourPillars.valuePropositionAndEthics.score} · Poster ${bc.fourPillars.posterAndSilentSelling.score} · Visual & Feed ${bc.fourPillars.visualIdentityAndGridFeed.score}`,
      ...(bc.driftFindings.length > 0
        ? [`• Temuan Drift Utama: ${bc.driftFindings[0].area} — ${bc.driftFindings[0].correctiveAction}`]
        : []),
      ...(bc.nextPeriodActionPlan.length > 0
        ? [
            `• Fokus Koreksi Bulan Depan: ${bc.nextPeriodActionPlan
              .slice(0, 2)
              .map((s) => `[${s.role}] ${s.action}`)
              .join('; ')}`,
          ]
        : [])
    );
  }

  const perfAudit = audits.find((rep) => rep.mode !== 'brand-consistency');
  if (perfAudit) {
    lines.push(
      '',
      `*Highlight Audit Performa (${perfAudit.channel})*`,
      `• Status: ${perfAudit.analysis.overallHealth}`,
      `• Metrik: ${perfAudit.metricsSummary}`,
      `• Rekomendasi Prioritas: ${perfAudit.analysis.priorityActionPlan.slice(0, 2).join('; ')}`
    );
  }

  lines.push('', `Laporan PDF lengkap terlampir. Terima kasih atas kolaborasinya!`);
  return lines.join('\n');
}
