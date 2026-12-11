import React, { useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Layers,
  MessageSquare,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type {
  BrandValuePropositionArchitecture,
  VpTestVerdict,
  VpThreeTestsResult,
} from '../shared/marketingTypes';

interface BrandVpArchitectSectionProps {
  architecture?: BrandValuePropositionArchitecture;
  onNotify?: (message: string) => void;
}

export function computeOverallVpVerdict(tests: VpThreeTestsResult): VpTestVerdict {
  const verdicts = [
    tests.soWhat.verdict,
    tests.canBeDisputed.verdict,
    tests.canCompetitorCopy.verdict,
  ];
  if (verdicts.some((v) => v === 'BELUM LOLOS')) return 'BELUM LOLOS';
  if (verdicts.every((v) => v === 'LOLOS')) return 'LOLOS';
  return 'SETENGAH LOLOS';
}

export function verdictBadgeStyles(verdict: VpTestVerdict): {
  bg: string;
  text: string;
  border: string;
  icon: React.ReactNode;
} {
  if (verdict === 'LOLOS') {
    return {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />,
    };
  }
  if (verdict === 'BELUM LOLOS') {
    return {
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      border: 'border-rose-200',
      icon: <XCircle className="h-3.5 w-3.5 text-rose-600" />,
    };
  }
  return {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />,
  };
}

export const BrandVpArchitectSection: React.FC<BrandVpArchitectSectionProps> = ({
  architecture,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'segments' | 'rational' | 'compliance' | 'touchpoints'>(
    'segments'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!architecture) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-xs text-slate-600">
        <div className="flex items-start gap-2.5">
          <Compass className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <div>
            <p className="font-semibold text-slate-800">
              Arsitektur Value Proposition &amp; 4 Titik Temu Pembeli belum terisi
            </p>
            <p className="mt-1 leading-relaxed text-slate-500">
              Jalankan <strong>Alur 1 (URL + Screenshot Visual Audit)</strong> di atas untuk klien yang
              sudah punya website, atau jalankan <strong>Alur 2 (Riset Google Mendalam)</strong> di
              bawah untuk klien baru. Hasilnya otomatis tersimpan ke Brand Brain dan dipakai oleh SEO
              Studio, Copywriting, serta Audit Poster.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const copyText = (key: string, label: string, text: string) => {
    if (!text.trim()) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      onNotify?.(`${label} berhasil disalin.`);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    });
  };

  const overallVerdict = computeOverallVpVerdict(architecture.threeTestsCheck);
  const overallBadge = verdictBadgeStyles(overallVerdict);

  return (
    <div className="rounded-xl border border-indigo-200 bg-white shadow-sm">
      <div className="border-b border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-white to-emerald-50/40 px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Compass className="h-3 w-3" />
              Value Proposition Architect
            </span>
            {typeof architecture.readinessScore === 'number' && (
              <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                Skor Kesiapan VP: {architecture.readinessScore}/100
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${overallBadge.bg} ${overallBadge.text} ${overallBadge.border}`}
            >
              {overallBadge.icon}
              3 Alat Uji VP: {overallVerdict}
            </span>
          </div>
          <span className="text-[10px] text-slate-400">
            Sinkron otomatis ke SEO Studio, Copywriting &amp; Audit Poster
          </span>
        </div>

        {/* Auto-Check 3 Alat Uji VP Summary Strip */}
        <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3">
          {[
            {
              key: 'soWhat',
              title: '1. Uji "Lalu Kenapa?" (So What?)',
              data: architecture.threeTestsCheck.soWhat,
            },
            {
              key: 'canBeDisputed',
              title: '2. Uji "Bisa Dibantah?" (Bukti Terukur)',
              data: architecture.threeTestsCheck.canBeDisputed,
            },
            {
              key: 'canCompetitorCopy',
              title: '3. Uji "Bisa Ditiru Pesaing?"',
              data: architecture.threeTestsCheck.canCompetitorCopy,
            },
          ].map((test) => {
            const st = verdictBadgeStyles(test.data.verdict);
            return (
              <div
                key={test.key}
                className={`rounded-lg border p-2.5 text-xs ${st.border} ${st.bg}/60`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">{test.title}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${st.bg} ${st.text}`}
                  >
                    {st.icon}
                    {test.data.verdict}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{test.data.reason}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50/70 px-3 py-2">
        {[
          {
            id: 'segments' as const,
            label: `VP per Segmen (${architecture.segmentPropositions.length})`,
            icon: <Layers className="h-3.5 w-3.5" />,
          },
          {
            id: 'rational' as const,
            label: 'Kalkulator Rational Value & 4 Biaya',
            icon: <Calculator className="h-3.5 w-3.5" />,
          },
          {
            id: 'compliance' as const,
            label: 'Emotional + Bukti Fisik & Etika',
            icon: <ShieldCheck className="h-3.5 w-3.5" />,
          },
          {
            id: 'touchpoints' as const,
            label: '4 Titik Temu Pembeli (Siap Salin)',
            icon: <Sparkles className="h-3.5 w-3.5" />,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-4">
        {activeTab === 'segments' && (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {architecture.segmentPropositions.map((seg, idx) => (
              <div
                key={`${seg.segmentName}-${idx}`}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-800">
                      Segmen #{idx + 1} · 1 Segmen = 1 VP
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(`seg-${idx}`, `VP ${seg.segmentName}`, seg.vpFormulaSentence)
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                    >
                      {copiedKey === `seg-${idx}` ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      Salin VP
                    </button>
                  </div>
                  <h4 className="mt-2 text-sm font-bold text-slate-900">{seg.segmentName}</h4>
                  <p className="mt-1 text-[11px] text-slate-600">
                    <strong className="text-slate-800">Pembeli:</strong> {seg.targetBuyer}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    <strong className="text-slate-800">Tugas Utama (JTBD):</strong> {seg.jobsToBeDone}
                  </p>
                  <p className="mt-1 text-[11px] text-rose-700">
                    <strong>Keraguan Terbesar:</strong> {seg.biggestDoubt}
                  </p>
                  <div className="mt-2.5 rounded-lg border border-indigo-200 bg-white p-2.5 text-xs font-semibold leading-relaxed text-indigo-950">
                    “{seg.vpFormulaSentence}”
                  </div>
                </div>
                {seg.measurableProofPoints.length > 0 && (
                  <div className="mt-3 border-t border-slate-200 pt-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Bukti Pendukung Terukur
                    </p>
                    <ul className="mt-1 space-y-1 text-[11px] text-slate-700">
                      {seg.measurableProofPoints.map((proof, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                          <span>{proof}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'rational' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Hitung per Pemakaian (Unit Economics)
                </p>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                    architecture.rationalValue.hasPricingData
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {architecture.rationalValue.hasPricingData
                    ? 'Berbasis Harga & Isi Produk'
                    : 'Estimasi Formula · Lengkapi Harga Klien'}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-800">
                {architecture.rationalValue.costPerUseSummary || 'Belum ada data harga/isi produk.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-xs">
                <p className="font-bold text-slate-800">Vs Alternatif Lebih Murah</p>
                <p className="mt-1 leading-relaxed text-slate-600">
                  {architecture.rationalValue.comparisonVsCheap}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-xs">
                <p className="font-bold text-slate-800">Vs Merek Lebih Mahal / Impor</p>
                <p className="mt-1 leading-relaxed text-slate-600">
                  {architecture.rationalValue.comparisonVsExpensive}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Penghematan 4 Biaya Pembeli (Kotler)
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: '1. Biaya Uang', value: architecture.rationalValue.kotlerFourCosts.money },
                  { label: '2. Biaya Waktu', value: architecture.rationalValue.kotlerFourCosts.time },
                  {
                    label: '3. Biaya Tenaga',
                    value: architecture.rationalValue.kotlerFourCosts.energy,
                  },
                  { label: '4. Biaya Risiko', value: architecture.rationalValue.kotlerFourCosts.risk },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-lg border border-slate-200 bg-white p-3 text-xs"
                  >
                    <p className="font-bold text-indigo-700">{c.label}</p>
                    <p className="mt-1 leading-relaxed text-slate-600">{c.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'compliance' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 text-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                Janji Emosional Utama
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {architecture.emotionalAndCompliance.emotionalPromise}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                <p className="font-bold text-slate-800">Bukti Fisik Pengikat Janji</p>
                <ul className="mt-2 space-y-1.5 text-slate-600">
                  {architecture.emotionalAndCompliance.physicalProofBindings.map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-3 text-xs">
                <p className="font-bold text-amber-900">Batas Etika &amp; Kepatuhan Klaim (Guardrail)</p>
                <ul className="mt-2 space-y-1.5 text-amber-900/90">
                  {architecture.emotionalAndCompliance.ethicsAndComplianceGuardrails.map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {architecture.emotionalAndCompliance.itemsToVerifyByClient.length > 0 && (
              <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-3 text-xs">
                <p className="font-bold text-rose-800">
                  Checklist Data [Wajib Diverifikasi Klien] (Jangan Mengarang Angka!)
                </p>
                <ul className="mt-1.5 space-y-1 text-rose-900">
                  {architecture.emotionalAndCompliance.itemsToVerifyByClient.map((tag, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                      <span>{tag}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === 'touchpoints' && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[
              {
                key: 'bio',
                title: '1. Bio Instagram / TikTok',
                icon: <UserCheck className="h-4 w-4 text-indigo-600" />,
                text: architecture.fourTouchpoints.bioIgTiktok,
              },
              {
                key: 'marketplace',
                title: '2. Judul Produk Marketplace (Shopee / Tokopedia)',
                icon: <ShoppingBag className="h-4 w-4 text-emerald-600" />,
                text: architecture.fourTouchpoints.marketplaceProductTitle,
              },
              {
                key: 'slide',
                title: '3. Konsep Foto Slide 1–3 & Kemasan',
                icon: <Package className="h-4 w-4 text-amber-600" />,
                text: architecture.fourTouchpoints.photoSlide1To3AndPackaging,
              },
              {
                key: 'wa',
                title: '4. Skrip Salam Pembuka Chat WA Admin',
                icon: <MessageSquare className="h-4 w-4 text-teal-600" />,
                text: architecture.fourTouchpoints.whatsappAdminGreetingScript,
              },
            ].map((card) => (
              <div
                key={card.key}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {card.icon}
                      <h4 className="text-xs font-bold text-slate-900">{card.title}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(card.key, card.title, card.text)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                    >
                      {copiedKey === card.key ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Salin
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-line rounded-lg border border-slate-200/80 bg-white p-2.5 text-xs leading-relaxed text-slate-700">
                    {card.text || 'Belum tersedia.'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
