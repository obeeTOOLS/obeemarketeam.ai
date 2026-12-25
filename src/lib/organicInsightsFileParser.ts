import { readSheet } from 'read-excel-file/browser';
import type {
  OrganicPostMetricRow,
  OrganicSpreadsheetSummary,
} from '../shared/marketingTypes';

const MAX_PARSED_ROWS = 250;

function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  // Detect delimiter from first line outside quotes (comma vs semicolon)
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semiCount = (firstLine.match(/;/g) ?? []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r') {
      continue;
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((v) => v !== '')) rows.push(row);
  }
  return rows;
}

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^a-z0-9\s%/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toNumberSafe(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }
  const str = String(value ?? '').trim();
  if (!str || str === '-' || str === 'N/A') return 0;
  // Handle Indonesian/European thousands separators (e.g. "1.250") vs US ("1,250")
  const cleaned = str.replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;
  let normalized = cleaned;
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '');
  } else if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/,/g, '');
  } else {
    normalized = cleaned.replace(/,/g, '.');
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function formatDateYmd(value: unknown): { label: string; epochDay: number | null } {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return { label: `${y}-${m}-${d}`, epochDay: Math.floor(value.getTime() / 86_400_000) };
  }
  const raw = String(value ?? '').trim();
  if (!raw) return { label: '', epochDay: null };

  // Try standard Date parse (handles Meta Business Suite "MM/DD/YYYY HH:mm", ISO "YYYY-MM-DD", etc.)
  const direct = Date.parse(raw);
  if (!Number.isNaN(direct)) {
    const dt = new Date(direct);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return { label: `${y}-${m}-${d}`, epochDay: Math.floor(dt.getTime() / 86_400_000) };
  }

  // Try DD/MM/YYYY format common in Indonesian Excel exports
  const dmy = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
    const dt = new Date(year, month - 1, day);
    if (!Number.isNaN(dt.getTime())) {
      const m = String(month).padStart(2, '0');
      const d = String(day).padStart(2, '0');
      return { label: `${year}-${m}-${d}`, epochDay: Math.floor(dt.getTime() / 86_400_000) };
    }
  }
  return { label: raw.slice(0, 24), epochDay: null };
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  // Exact match first
  for (const cand of candidates) {
    const exact = headers.findIndex((h) => h === cand);
    if (exact >= 0) return exact;
  }
  // Substring match
  for (const cand of candidates) {
    const partial = headers.findIndex((h) => h.includes(cand));
    if (partial >= 0) return partial;
  }
  return -1;
}

function summarizeMatrixToOrganicSummary(
  matrix: unknown[][],
  fileName: string
): OrganicSpreadsheetSummary {
  if (matrix.length < 2) {
    throw new Error('File tidak berisi baris data konten (minimal 1 baris header + 1 baris konten).');
  }

  // Locate header row (Meta Business Suite exports sometimes have 1-2 metadata title rows at top)
  let headerRowIdx = 0;
  const headerKeywords = [
    'views',
    'tayangan',
    'reach',
    'jangkauan',
    'impressions',
    'likes',
    'suka',
    'comments',
    'komentar',
    'description',
    'publish time',
    'post type',
    'caption',
    'judul',
  ];
  let bestMatches = -1;
  for (let r = 0; r < Math.min(matrix.length, 8); r += 1) {
    const normalizedRow = matrix[r].map(normalizeHeader);
    let score = 0;
    for (const h of normalizedRow) {
      if (headerKeywords.some((kw) => h.includes(kw))) score += 1;
    }
    if (score > bestMatches) {
      bestMatches = score;
      headerRowIdx = r;
    }
  }

  const headers = matrix[headerRowIdx].map(normalizeHeader);

  const idxTitle = findColumnIndex(headers, [
    'description',
    'caption',
    'title',
    'judul',
    'post message',
    'message',
    'nama konten',
    'konten',
    'video title',
    'post',
  ]);
  const idxType = findColumnIndex(headers, [
    'post type',
    'jenis postingan',
    'content type',
    'format',
    'type',
    'tipe',
  ]);
  const idxDate = findColumnIndex(headers, [
    'publish time',
    'waktu publikasi',
    'date',
    'tanggal',
    'created',
    'posted',
    'time',
  ]);
  const idxViews = findColumnIndex(headers, [
    'views',
    'tayangan',
    'plays',
    'pemutaran',
    'video views',
    'impressions',
    'tayangan video',
    '3-second video views',
  ]);
  const idxReach = findColumnIndex(headers, [
    'reach',
    'jangkauan',
    'accounts reached',
    'akun yang dijangkau',
    'pemirsa',
    'viewers',
  ]);
  const idxLikes = findColumnIndex(headers, ['likes', 'suka', 'reactions', 'reaksi']);
  const idxComments = findColumnIndex(headers, ['comments', 'komentar', 'komen']);
  const idxShares = findColumnIndex(headers, ['shares', 'dibagikan', 'share', 'kirim']);
  const idxSaves = findColumnIndex(headers, ['saves', 'disimpan', 'simpan', 'bookmarks']);
  const idxFollows = findColumnIndex(headers, [
    'follows',
    'pengikut baru',
    'new followers',
    'pengikut',
    'followers',
  ]);
  const idxPermalink = findColumnIndex(headers, ['permalink', 'link', 'url']);

  if (idxViews < 0 && idxReach < 0 && idxLikes < 0) {
    throw new Error(
      'Kolom metrik konten (Views/Tayangan, Reach/Jangkauan, atau Likes) tidak ditemukan. Pastikan ini file ekspor Insights Konten dari Meta Business Suite / TikTok / Spreadsheet.'
    );
  }

  const parsedPosts: Array<OrganicPostMetricRow & { epochDay: number | null }> = [];
  const dataRows = matrix.slice(headerRowIdx + 1, headerRowIdx + 1 + MAX_PARSED_ROWS);

  for (let i = 0; i < dataRows.length; i += 1) {
    const r = dataRows[i];
    if (!r || r.every((cell) => String(cell ?? '').trim() === '')) continue;

    const rawTitle = idxTitle >= 0 ? String(r[idxTitle] ?? '').trim() : '';
    const rawType = idxType >= 0 ? String(r[idxType] ?? '').trim() : 'Post';
    // Skip summary/total footer rows
    if (/^(total|jumlah|summary|ringkasan)$/i.test(rawTitle)) continue;

    const viewsVal = idxViews >= 0 ? toNumberSafe(r[idxViews]) : 0;
    const reachVal = idxReach >= 0 ? toNumberSafe(r[idxReach]) : 0;
    const effectiveViews = viewsVal > 0 ? viewsVal : reachVal;
    const likes = idxLikes >= 0 ? toNumberSafe(r[idxLikes]) : 0;
    const comments = idxComments >= 0 ? toNumberSafe(r[idxComments]) : 0;
    const shares = idxShares >= 0 ? toNumberSafe(r[idxShares]) : 0;
    const saves = idxSaves >= 0 ? toNumberSafe(r[idxSaves]) : 0;
    const follows = idxFollows >= 0 ? toNumberSafe(r[idxFollows]) : 0;
    const { label: dateLabel, epochDay } = idxDate >= 0 ? formatDateYmd(r[idxDate]) : { label: '', epochDay: null };
    const permalink = idxPermalink >= 0 ? String(r[idxPermalink] ?? '').trim().slice(0, 260) : undefined;

    if (effectiveViews === 0 && likes === 0 && comments === 0 && !rawTitle) continue;

    const cleanTitle = rawTitle
      ? rawTitle.replace(/\s+/g, ' ').slice(0, 110)
      : `${rawType || 'Konten'} #${i + 1}${dateLabel ? ` (${dateLabel})` : ''}`;

    parsedPosts.push({
      title: cleanTitle,
      postType: rawType.slice(0, 40) || 'Post',
      publishedAt: dateLabel || '-',
      views: Math.round(effectiveViews),
      reach: Math.round(reachVal),
      likes: Math.round(likes),
      comments: Math.round(comments),
      shares: Math.round(shares),
      saves: Math.round(saves),
      follows: Math.round(follows),
      permalink: permalink && /^https?:\/\//i.test(permalink) ? permalink : undefined,
      epochDay,
    });
  }

  if (parsedPosts.length === 0) {
    throw new Error('Tidak ada baris konten valid yang terbaca dari file tersebut.');
  }

  const totalViews = parsedPosts.reduce((sum, p) => sum + p.views, 0);
  const totalReach = parsedPosts.reduce((sum, p) => sum + p.reach, 0);
  const totalLikes = parsedPosts.reduce((sum, p) => sum + p.likes, 0);
  const totalComments = parsedPosts.reduce((sum, p) => sum + p.comments, 0);
  const totalShares = parsedPosts.reduce((sum, p) => sum + p.shares, 0);
  const totalSaves = parsedPosts.reduce((sum, p) => sum + p.saves, 0);
  const totalFollows = parsedPosts.reduce((sum, p) => sum + p.follows, 0);
  const zeroCommentPostsCount = parsedPosts.filter((p) => p.comments === 0).length;

  const commentRatePct =
    totalViews > 0 ? Math.round((totalComments / totalViews) * 10000) / 100 : 0;
  const saveVsLikeRatio =
    totalLikes > 0 ? Math.round((totalSaves / totalLikes) * 100) / 100 : totalSaves > 0 ? 1 : 0;
  const savesExceedLikes = totalSaves > totalLikes && totalSaves > 0;
  const reachVsViewsRatioPct =
    totalViews > 0 && totalReach > 0
      ? Math.round((totalReach / totalViews) * 1000) / 10
      : 0;

  // Posting pattern analysis (days per post, max in single day, longest empty gap)
  const dayCounts = new Map<number, number>();
  const datedLabels: Array<{ epochDay: number; label: string }> = [];
  for (const p of parsedPosts) {
    if (p.epochDay !== null) {
      dayCounts.set(p.epochDay, (dayCounts.get(p.epochDay) ?? 0) + 1);
      datedLabels.push({ epochDay: p.epochDay, label: p.publishedAt });
    }
  }
  const uniqueDays = Array.from(dayCounts.keys()).sort((a, b) => a - b);
  let maxPostsInSingleDay = 0;
  dayCounts.forEach((count) => {
    if (count > maxPostsInSingleDay) maxPostsInSingleDay = count;
  });
  let longestEmptyGapDays = 0;
  for (let i = 1; i < uniqueDays.length; i += 1) {
    const gap = Math.max(0, uniqueDays[i] - uniqueDays[i - 1] - 1);
    if (gap > longestEmptyGapDays) longestEmptyGapDays = gap;
  }

  let dateRangeLabel = `${parsedPosts.length} Konten`;
  if (datedLabels.length > 0) {
    datedLabels.sort((a, b) => a.epochDay - b.epochDay);
    const start = datedLabels[0].label;
    const end = datedLabels[datedLabels.length - 1].label;
    dateRangeLabel = start === end ? start : `${start} s/d ${end}`;
  }

  const patternNotes: string[] = [`${parsedPosts.length} posting di ${uniqueDays.length || '?'} hari aktif`];
  if (maxPostsInSingleDay >= 4) {
    patternNotes.push(`terdeteksi penumpukan ${maxPostsInSingleDay} konten dalam 1 hari`);
  }
  if (longestEmptyGapDays >= 3) {
    patternNotes.push(`ada jeda ${longestEmptyGapDays} hari kosong tanpa posting`);
  } else if (uniqueDays.length >= 3 && maxPostsInSingleDay <= 2) {
    patternNotes.push('ritme upload relatif konsisten');
  }

  const joinedTypes = parsedPosts.map((p) => p.postType.toLowerCase()).join(' ');
  const platformDetected = joinedTypes.includes('tiktok')
    ? 'TikTok'
    : joinedTypes.includes('ig') || joinedTypes.includes('reel') || joinedTypes.includes('carousel')
      ? 'Instagram (Meta Business Suite)'
      : 'Instagram / Meta Insights';

  const stripEpoch = ({ epochDay: _ignore, ...rest }: OrganicPostMetricRow & { epochDay: number | null }): OrganicPostMetricRow => rest;

  const sortedDesc = [...parsedPosts].sort((a, b) => b.views - a.views);
  const topPosts = sortedDesc.slice(0, 3).map(stripEpoch);
  const bottomPool =
    sortedDesc.length > 3 ? sortedDesc.slice(3).reverse() : [...sortedDesc].reverse();
  const bottomPosts = bottomPool.slice(0, 3).map(stripEpoch);

  return {
    fileName: fileName.slice(0, 80),
    platformDetected,
    dateRangeLabel,
    totalPosts: parsedPosts.length,
    totalViews,
    totalReach,
    totalLikes,
    totalComments,
    totalShares,
    totalSaves,
    totalFollows,
    commentRatePct,
    saveVsLikeRatio,
    savesExceedLikes,
    reachVsViewsRatioPct,
    zeroCommentPostsCount,
    maxPostsInSingleDay,
    longestEmptyGapDays,
    postingPatternSummary: patternNotes.join(' · '),
    topPosts,
    bottomPosts,
  };
}

export async function parseOrganicInsightsFile(file: File): Promise<OrganicSpreadsheetSummary> {
  const name = file.name || 'meta-insights.csv';
  const lower = name.toLowerCase();
  const maxFileBytes = 8 * 1024 * 1024;
  if (file.size > maxFileBytes) {
    throw new Error('Ukuran file maksimal 8 MB.');
  }

  if (lower.endsWith('.xlsx')) {
    const sheetData = await readSheet(file);
    return summarizeMatrixToOrganicSummary(sheetData as unknown[][], name);
  }

  if (lower.endsWith('.csv') || lower.endsWith('.tsv') || file.type.includes('csv') || file.type.includes('text')) {
    const text = await file.text();
    const matrix = parseCsvMatrix(text);
    return summarizeMatrixToOrganicSummary(matrix, name);
  }

  throw new Error(
    'Format file harus .csv atau .xlsx (ekspor Meta Business Suite / TikTok / Excel).'
  );
}

export function downloadSampleOrganicInsightsCsv(brandName?: string): void {
  const safeBrand = (brandName || 'Brand')
    .replace(/["\r\n,]+/g, ' ')
    .trim()
    .slice(0, 40);
  const slug = safeBrand.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand';
  const sample = [
    'Publish time,Post type,Description,Views,Reach,Likes,Comments,Shares,Saves,Follows',
    `2026-12-18 19:00,IG Reel,"3 kesalahan umum audiens ${safeBrand} yang paling sering bikin rugi waktu",1240,980,68,16,31,84,14`,
    `2026-12-19 19:15,IG Carousel,"Checklist 3 menit sebelum ambil keputusan — panduan praktis ${safeBrand}",620,390,41,8,12,59,7`,
    `2026-12-21 12:00,IG Image,"Info umum seri 12/17: teori dasar industri",115,62,9,0,0,3,0`,
    `2026-12-23 19:00,IG Reel,"Perbandingan cara lama vs cara praktis ${safeBrand} dalam 30 detik",980,790,54,13,26,71,11`,
    `2026-12-24 10:00,IG Carousel,"Pengumuman jadwal & update terbaru ${safeBrand}",140,78,11,0,1,4,1`,
  ].join('\n');
  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `contoh-meta-insights-${slug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
