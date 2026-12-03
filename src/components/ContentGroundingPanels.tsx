import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  MapPin,
} from 'lucide-react';
import { useState } from 'react';
import type {
  ContentEvidenceAngle,
  ContentEvidencePack,
} from '../shared/marketingTypes';

export function parseContentReferenceUrls(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
}

const ANGLE_OPTIONS: Array<{
  value: ContentEvidenceAngle;
  label: string;
}> = [
  { value: 'balanced', label: 'Seimbang (Auto)' },
  { value: 'opinion-review', label: 'Ulasan & Reaksi Opini' },
  { value: 'data-education', label: 'Edukasi Berbasis Data' },
  { value: 'comparison', label: 'Komparasi (A vs B / Mitos vs Fakta)' },
];

function labelAngle(angle: ContentEvidenceAngle): string {
  return ANGLE_OPTIONS.find((o) => o.value === angle)?.label ?? 'Seimbang (Auto)';
}

interface ContentSourceGroundingControlProps {
  idPrefix: string;
  referenceUrlsText: string;
  onReferenceUrlsChange: (value: string) => void;
  includeDataComparison: boolean;
  onIncludeDataComparisonChange: (checked: boolean) => void;
  evidenceAngle: ContentEvidenceAngle;
  onEvidenceAngleChange: (angle: ContentEvidenceAngle) => void;
  marketRegion: string;
  onMarketRegionChange: (region: string) => void;
  disabled?: boolean;
}

export function ContentSourceGroundingControl({
  idPrefix,
  referenceUrlsText,
  onReferenceUrlsChange,
  includeDataComparison,
  onIncludeDataComparisonChange,
  evidenceAngle,
  onEvidenceAngleChange,
  marketRegion,
  onMarketRegionChange,
  disabled = false,
}: ContentSourceGroundingControlProps) {
  const parsedUrls = parseContentReferenceUrls(referenceUrlsText);
  const showAdvancedRow = parsedUrls.length > 0 || includeDataComparison;

  return (
    <div className="p-4 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-xl space-y-3">
      <div className="flex items-start gap-2.5">
        <Globe className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#162A47]">
            Sumber Referensi URL &amp; Data Statistik Komparasi (Opsional · Google Search Grounding)
          </div>
          <p className="text-[11px] text-[#64748B] mt-0.5 leading-relaxed">
            Masukkan link artikel/berita/studi kasus untuk memperkaya konten ulasan atau opini, dan
            aktifkan pencarian statistik agar klaim didukung data nyata (bukan asumsi).
          </p>
        </div>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-ref-urls`}
          className="flex items-center justify-between gap-2 text-xs font-semibold text-[#162A47] mb-1"
        >
          <span className="inline-flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#1A7A62]" />
            <span>URL Sumber Referensi (Opsional, maks. 3 link pisahkan koma)</span>
          </span>
          {parsedUrls.length > 0 && (
            <span className="font-mono text-[11px] text-[#1A7A62] tabular-nums">
              {parsedUrls.length} URL aktif
            </span>
          )}
        </label>
        <input
          id={`${idPrefix}-ref-urls`}
          type="text"
          disabled={disabled}
          value={referenceUrlsText}
          onChange={(e) => onReferenceUrlsChange(e.target.value)}
          placeholder="Contoh: https://berita-industri.com/tren-konten-2026, https://blog.com/studi-kasus"
          className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none disabled:bg-[#F7F3EC]"
        />
      </div>

      <label className="flex items-start gap-2.5 p-3 bg-white border border-[#E6DFD5] rounded-lg cursor-pointer hover:border-[#1A7A62]/55 transition-colors">
        <input
          type="checkbox"
          checked={includeDataComparison}
          disabled={disabled}
          onChange={(e) => onIncludeDataComparisonChange(e.target.checked)}
          className="mt-0.5 accent-[#1A7A62] w-4 h-4 shrink-0"
        />
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#162A47] inline-flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-[#E87D1E]" />
            <span>Perkuat dengan Data Statistik &amp; Komparasi (Google Search Grounding)</span>
          </div>
          <p className="text-[11px] text-[#64748B] mt-0.5 leading-relaxed">
            AI akan mencari angka tren, hasil riset, atau benchmark pembanding terbaru lengkap
            dengan sumber aslinya (menambah waktu proses ~4–8 detik, nol angka karangan).
          </p>
        </div>
      </label>

      {showAdvancedRow && (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
          <div className="sm:col-span-7">
            <label
              htmlFor={`${idPrefix}-angle`}
              className="block text-xs font-semibold text-[#162A47] mb-1"
            >
              Sudut Pandang / Gaya Penyajian Data
            </label>
            <select
              id={`${idPrefix}-angle`}
              disabled={disabled}
              value={evidenceAngle}
              onChange={(e) => onEvidenceAngleChange(e.target.value as ContentEvidenceAngle)}
              className="w-full h-9 px-3 text-xs font-medium text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            >
              {ANGLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor={`${idPrefix}-region`}
              className="flex items-center gap-1 text-xs font-semibold text-[#162A47] mb-1"
            >
              <MapPin className="w-3 h-3 text-[#1A7A62]" />
              <span>Wilayah Data</span>
            </label>
            <input
              id={`${idPrefix}-region`}
              type="text"
              disabled={disabled}
              value={marketRegion}
              onChange={(e) => onMarketRegionChange(e.target.value)}
              placeholder="Indonesia / Global"
              className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}

interface ContentEvidencePackCardProps {
  evidencePack: ContentEvidencePack;
}

export function ContentEvidencePackCard({ evidencePack }: ContentEvidencePackCardProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const statusText =
    evidencePack.status === 'live_search'
      ? 'Terverifikasi Live Google Search & Referensi Web'
      : evidencePack.status === 'url_only'
        ? 'Diekstrak dari URL Referensi'
        : 'Catatan Grounding (Tanpa Statistik Tambahan)';

  const isLive = evidencePack.status === 'live_search' || evidencePack.status === 'url_only';

  function copyPoint(idx: number, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx((curr) => (curr === idx ? null : curr)), 1600);
  }

  return (
    <div className="p-4 sm:p-5 bg-[#FAF6F0]/75 border border-[#1A7A62]/40 rounded-xl space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className={`font-bold ${isLive ? 'text-[#1A7A62]' : 'text-[#D26D14]'}`}>
              ● {statusText}
            </span>
            <span className="text-[#94A3B8]">·</span>
            <span className="text-[#475569]">Angle: {labelAngle(evidencePack.angle)}</span>
          </div>
          {evidencePack.summary && (
            <p className="text-xs text-[#334155] leading-relaxed max-w-3xl">
              {evidencePack.summary}
            </p>
          )}
        </div>
      </div>

      {evidencePack.sourceUrlHighlights.length > 0 && (
        <div className="p-3.5 bg-white border border-[#E6DFD5] rounded-lg space-y-1.5">
          <div className="text-xs font-bold text-[#162A47] inline-flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#1A7A62]" />
            <span>Intisari dari URL Referensi</span>
          </div>
          <ul className="space-y-1 text-xs text-[#334155] list-disc pl-4">
            {evidencePack.sourceUrlHighlights.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {evidencePack.dataPoints.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-[#162A47] inline-flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-[#E87D1E]" />
            <span>
              Data Statistik &amp; Komparasi yang Dipakai ({evidencePack.dataPoints.length})
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {evidencePack.dataPoints.map((point, idx) => {
              const citationText = `${point.metricOrFact}${
                point.comparisonContext ? ` — ${point.comparisonContext}` : ''
              } (Sumber: ${point.sourceName}${point.yearOrPeriod ? ` ${point.yearOrPeriod}` : ''})`;

              return (
                <div
                  key={idx}
                  className="p-3.5 bg-white border border-[#E6DFD5] rounded-lg flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-[#162A47] leading-snug">
                        {point.metricOrFact}
                      </p>
                      <button
                        type="button"
                        onClick={() => copyPoint(idx, citationText)}
                        aria-label="Salin data dan sumber"
                        className="p-1 text-[#64748B] hover:text-[#162A47] shrink-0"
                        title="Salin data + sumber untuk slide/caption"
                      >
                        {copiedIdx === idx ? (
                          <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    {point.comparisonContext && (
                      <p className="text-[11px] text-[#475569] leading-relaxed">
                        {point.comparisonContext}
                      </p>
                    )}
                  </div>

                  <div className="pt-1.5 border-t border-[#F1ECE4] flex items-center justify-between gap-2 font-mono text-[10px] text-[#64748B]">
                    <span className="truncate">
                      Sumber: {point.sourceName}
                      {point.yearOrPeriod ? ` (${point.yearOrPeriod})` : ''}
                    </span>
                    {point.sourceUrl && (
                      <a
                        href={point.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#1A7A62] hover:underline shrink-0"
                      >
                        <span>Cek</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {evidencePack.sources.length > 0 && (
        <div className="pt-2.5 border-t border-[#E6DFD5]">
          <div className="text-[11px] font-bold text-[#162A47] mb-1.5">
            Tautan Sumber Referensi &amp; Verifikasi ({evidencePack.sources.length})
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {evidencePack.sources.map((src, idx) => (
              <li key={idx}>
                <a
                  href={src.uri}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#1A7A62] hover:underline truncate max-w-full"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span className="truncate">{src.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
