import type { ParsedCsvCampaignRow } from '../shared/marketingTypes';

function parseCsvLines(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',' || ch === ';') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

function parseNumeric(val: string | undefined): number {
  if (!val) return 0;
  const cleaned = val
    .replace(/rp/gi, '')
    .replace(/usd|idr|sgd|\$|%|x/gi, '')
    .replace(/\s+/g, '')
    .trim();

  if (!cleaned) return 0;

  // Handle thousand separators like 18.500.000 or 18,500,000
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, '')) || 0;
  }
  if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) {
    return Number(cleaned.replace(/,/g, '')) || 0;
  }
  // European decimal comma e.g. 1,45
  if (/^\d+,\d{1,2}$/.test(cleaned)) {
    return Number(cleaned.replace(',', '.')) || 0;
  }

  return Number(cleaned.replace(/,/g, '')) || 0;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const idx = headers.findIndex((h) => h.includes(cand));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseAdsReportCsv(rawCsv: string): ParsedCsvCampaignRow[] {
  const table = parseCsvLines(rawCsv);
  if (table.length < 2) {
    throw new Error('CSV harus memiliki minimal 1 baris header dan 1 baris data kampanye.');
  }

  const headers = table[0].map((h) => h.toLowerCase().trim());

  const idxName = findColumnIndex(headers, ['campaign name', 'campaign', 'ad set', 'nama kampanye', 'name']);
  const idxChannel = findColumnIndex(headers, ['channel', 'platform', 'placement', 'kanal']);
  const idxCtr = findColumnIndex(headers, ['ctr', 'click-through']);
  const idxCpc = findColumnIndex(headers, ['cpc', 'cost per click', 'cost per link click']);
  const idxRoas = findColumnIndex(headers, ['roas', 'purchase roas', 'return on ad spend']);
  const idxEr = findColumnIndex(headers, ['engagement rate', 'engagement', 'er']);
  const idxCvr = findColumnIndex(headers, ['conversion rate', 'conv. rate', 'cvr', 'result rate']);
  const idxSpend = findColumnIndex(headers, ['amount spent', 'ad spend', 'spend', 'cost', 'biaya']);
  const idxCurrency = findColumnIndex(headers, ['currency', 'mata uang']);
  const idxImpressions = findColumnIndex(headers, ['impressions', 'tayangan']);
  const idxClicks = findColumnIndex(headers, ['clicks', 'link clicks', 'klik']);
  const idxConversions = findColumnIndex(headers, ['purchases', 'conversions', 'results', 'konversi']);
  const idxFrequency = findColumnIndex(headers, ['frequency', 'frekuensi']);
  const idxNotes = findColumnIndex(headers, ['notes', 'catatan']);

  const parsedRows: ParsedCsvCampaignRow[] = [];

  for (let r = 1; r < table.length; r++) {
    const cols = table[r];
    const campaignTitle =
      (idxName !== -1 ? cols[idxName] : '') || `Imported Campaign #${r}`;
    const channel = (idxChannel !== -1 ? cols[idxChannel] : '') || 'Meta Ads / Google Ads (CSV)';

    const impressions = idxImpressions !== -1 ? parseNumeric(cols[idxImpressions]) : 0;
    const clicks = idxClicks !== -1 ? parseNumeric(cols[idxClicks]) : 0;
    const conversions = idxConversions !== -1 ? parseNumeric(cols[idxConversions]) : 0;
    const adSpend = idxSpend !== -1 ? parseNumeric(cols[idxSpend]) : 0;

    let ctr = idxCtr !== -1 ? parseNumeric(cols[idxCtr]) : 0;
    if (!ctr && impressions > 0 && clicks > 0) {
      ctr = Number(((clicks / impressions) * 100).toFixed(2));
    }

    let cpc = idxCpc !== -1 ? parseNumeric(cols[idxCpc]) : 0;
    if (!cpc && adSpend > 0 && clicks > 0) {
      cpc = Number((adSpend / clicks).toFixed(2));
    }

    let conversionRate = idxCvr !== -1 ? parseNumeric(cols[idxCvr]) : 0;
    if (!conversionRate && clicks > 0 && conversions > 0) {
      conversionRate = Number(((conversions / clicks) * 100).toFixed(2));
    }

    const roas = idxRoas !== -1 ? parseNumeric(cols[idxRoas]) : 0;
    const engagementRate = idxEr !== -1 ? parseNumeric(cols[idxEr]) : 0;

    const rawCurr = idxCurrency !== -1 ? cols[idxCurrency].toUpperCase() : '';
    const currency =
      rawCurr === 'USD' || rawCurr === 'SGD' || rawCurr === 'IDR'
        ? rawCurr
        : cpc > 100 || adSpend > 100000
        ? 'IDR'
        : 'USD';

    const noteParts: string[] = [];
    if (idxNotes !== -1 && cols[idxNotes]) noteParts.push(cols[idxNotes]);
    if (idxFrequency !== -1 && cols[idxFrequency]) noteParts.push(`Frequency: ${cols[idxFrequency]}`);
    if (impressions > 0) noteParts.push(`Impressions: ${impressions.toLocaleString('id-ID')}`);
    if (clicks > 0) noteParts.push(`Clicks: ${clicks.toLocaleString('id-ID')}`);
    if (conversions > 0) noteParts.push(`Conversions: ${conversions.toLocaleString('id-ID')}`);

    parsedRows.push({
      campaignTitle,
      channel,
      ctr,
      cpc,
      roas,
      engagementRate,
      conversionRate,
      adSpend,
      currency,
      notes: noteParts.join(' · ') || 'Diimpor dari laporan CSV.',
    });
  }

  return parsedRows;
}

export function downloadSampleAdsCsv(): void {
  const sample = [
    'Campaign Name,Platform,Amount Spent,Currency,Impressions,Clicks,CTR (%),CPC,Conversions,Conversion Rate (%),Engagement Rate (%),Purchase ROAS,Frequency,Notes',
    'Meta Reels — Promo Akhir Tahun 35%,Meta Ads (IG Reels),18500000,IDR,580000,5362,0.92,3450,62,1.16,2.1,1.65,3.8,Visual masih statis dan traffic ke homepage',
    'Meta UGC — Retargeting Keranjang,Meta Ads (Stories & Feed),7200000,IDR,145000,3480,2.40,2069,98,2.82,4.9,4.25,2.2,Video testimoni 15 detik performa stabil',
    'Google Search — Serum Skin Barrier,Google Search Ads,9400000,IDR,84000,3276,3.90,2869,51,1.56,3.1,2.35,1.4,CTR tinggi namun bounce rate LP tinggi di mobile',
  ].join('\n');

  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sample-ads-performance-report.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
