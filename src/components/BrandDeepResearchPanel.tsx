import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Loader2,
  MessageSquareQuote,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { requestDeepBrandMarketResearch } from '../lib/apiClient';
import type {
  BrandBrain,
  BrandDeepMarketResearchResult,
  BrandDeepResearchIntentType,
  OutputLanguage,
} from '../shared/marketingTypes';
import { computeOverallVpVerdict } from './BrandVpArchitectSection';

export type DeepResearchApplyMode = 'merge-all' | 'knowledge-only';

interface BrandDeepResearchPanelProps {
  draftBrand: BrandBrain;
  defaultLanguage: OutputLanguage;
  currentDocsCount: number;
  onApplyResearch: (
    result: BrandDeepMarketResearchResult,
    mode: DeepResearchApplyMode,
    includeEnhancedUsp: boolean
  ) => void;
  onJumpToKnowledgeBase: () => void;
}

function intentBadgeStyle(intent: BrandDeepResearchIntentType): string {
  switch (intent) {
    case 'Transactional':
      return 'bg-[#E6F4F0] text-[#1A7A62] border-[#B7E1D4]';
    case 'Commercial':
      return 'bg-[#FFF3E6] text-[#C65F0E] border-[#FAD4AE]';
    case 'Navigational':
      return 'bg-[#EEF2F8] text-[#1F3A5F] border-[#CBD5E1]';
    case 'Informational':
    default:
      return 'bg-[#F5EFE6] text-[#6B4E2E] border-[#E2D4C0]';
  }
}

export function BrandDeepResearchPanel({
  draftBrand,
  defaultLanguage,
  currentDocsCount,
  onApplyResearch,
  onJumpToKnowledgeBase,
}: BrandDeepResearchPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [focusArea, setFocusArea] = useState('');
  const [showNewClientBrief, setShowNewClientBrief] = useState(false);
  const [rawPriceAndSize, setRawPriceAndSize] = useState('');
  const [rawOriginCity, setRawOriginCity] = useState('');
  const [rawStrengths, setRawStrengths] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BrandDeepMarketResearchResult | null>(null);
  const [includeEnhancedUsp, setIncludeEnhancedUsp] = useState(true);
  const [appliedMode, setAppliedMode] = useState<DeepResearchApplyMode | null>(null);

  useEffect(() => {
    setResult(null);
    setError(null);
    setAppliedMode(null);
    setFocusArea('');
    setRawPriceAndSize('');
    setRawOriginCity('');
    setRawStrengths('');
    setIncludeEnhancedUsp(true);
  }, [draftBrand.id]);

  const canRun = Boolean(
    draftBrand.brandName.trim() && draftBrand.industryNiche.trim() && !loading
  );

  async function handleRunResearch() {
    if (!draftBrand.brandName.trim() || !draftBrand.industryNiche.trim()) {
      setError('Isi Nama Brand dan Industri / Niche terlebih dahulu sebelum menjalankan riset.');
      return;
    }

    setLoading(true);
    setError(null);
    setAppliedMode(null);
    try {
      const hasRawBrief = Boolean(
        rawPriceAndSize.trim() || rawOriginCity.trim() || rawStrengths.trim()
      );
      const { data } = await requestDeepBrandMarketResearch({
        brand: draftBrand,
        focusArea: focusArea.trim() || undefined,
        rawClientBrief: hasRawBrief
          ? {
              priceAndSize: rawPriceAndSize.trim() || undefined,
              originCity: rawOriginCity.trim() || undefined,
              rawStrengths: rawStrengths.trim() || undefined,
            }
          : undefined,
        language: defaultLanguage,
      });
      setResult(data);
      setIsExpanded(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Riset Google Mendalam gagal dijalankan. Silakan coba beberapa saat lagi.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleApply(mode: DeepResearchApplyMode) {
    if (!result) return;
    onApplyResearch(result, mode, includeEnhancedUsp);
    setAppliedMode(mode);
  }

  return (
    <div className="p-6 bg-[#F6FAF8] border-b border-[#DCE9E3] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#1A7A62]">
            <Search className="w-3.5 h-3.5" />
            <span>Riset Google Mendalam · Search Intent &amp; Data Pasar Nyata</span>
          </div>
          <h2 className="text-sm font-bold text-[#162A47]">
            Audit Keyword Google, Ulasan Pembeli &amp; Celah Kompetitor untuk{' '}
            <span className="text-[#1A7A62]">{draftBrand.brandName.trim() || 'Brand Ini'}</span>
          </h2>
          <p className="text-xs text-[#475569] leading-relaxed max-w-3xl">
            Menjalankan 3 penelusuran Google langsung secara paralel untuk memetakan klaster keyword
            berdasarkan <em>Search Intent</em>, sentimen &amp; keberatan pembeli nyata, serta peta
            perbandingan kompetitor—lalu hasilnya bisa langsung disimpan ke Brand Brain &amp; Brand
            Knowledge Base agar seluruh agen AI menulis berbasis data pasar nyata.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#EAF4F0] border border-[#CBE0D6] rounded-lg shrink-0 self-start transition-colors"
        >
          <span>{isExpanded ? 'Sembunyikan Panel' : 'Buka Panel Riset'}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-4 pt-1">
          <div className="flex flex-col md:flex-row gap-2.5">
            <input
              type="text"
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
              maxLength={300}
              placeholder="Fokus riset opsional (misal: kado anniversary, target klien B2B, atau komparasi produk unggulan)"
              className="flex-1 h-10 px-3.5 text-xs bg-white border border-[#CBE0D6] rounded-lg text-[#162A47] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1A7A62]/25 focus:border-[#1A7A62]"
            />
            <button
              type="button"
              onClick={handleRunResearch}
              disabled={!canRun}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] disabled:opacity-55 rounded-lg whitespace-nowrap transition-colors shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menelusuri Google Search...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#FEF08A]" />
                  <span>
                    Jalankan Riset Google ({draftBrand.brandName.trim() || 'Brand Aktif'})
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Alur 2: Input Klien Baru Belum Punya VP (Opsional) */}
          <div className="rounded-xl border border-[#CBE0D6] bg-white p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#162A47]">
                  Mode Klien Baru / Belum Punya Value Proposition (Opsional)
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Isi kisaran harga/isi, kota asal, dan keunggulan mentah agar AI menghitung Rational Value (biaya per pemakaian) &amp; menyusun VP 3 segmen + 4 Titik Temu Pembeli tanpa mengarang angka.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewClientBrief((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#CBE0D6] bg-[#F6FAF8] px-2.5 py-1 text-[11px] font-semibold text-[#1A7A62] hover:bg-[#EAF4F0]"
              >
                {showNewClientBrief ? 'Tutup Input Klien Baru' : '+ Isi Data Klien Baru'}
              </button>
            </div>
            {showNewClientBrief && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                <input
                  type="text"
                  value={rawPriceAndSize}
                  onChange={(e) => setRawPriceAndSize(e.target.value)}
                  maxLength={260}
                  placeholder="Kisaran harga & ukuran/isi (mis. 250ml Rp45rb, 500ml Rp78rb / 30 sajian)"
                  className="h-9 px-3 text-xs bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg text-[#162A47] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#1A7A62] focus:outline-none"
                />
                <input
                  type="text"
                  value={rawOriginCity}
                  onChange={(e) => setRawOriginCity(e.target.value)}
                  maxLength={120}
                  placeholder="Kota / daerah asal produksi (mis. Batu, Malang / Bandung / Garut)"
                  className="h-9 px-3 text-xs bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg text-[#162A47] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#1A7A62] focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={rawStrengths}
                  onChange={(e) => setRawStrengths(e.target.value)}
                  maxLength={600}
                  placeholder="Keunggulan mentah dari klien (mis. fermentasi alami apel Malang tanpa air tambahan, sudah ada BPOM/Halal, garansi pecah ganti baru — biarkan kosong jika belum pasti agar ditandai [Wajib Diverifikasi Klien])"
                  className="md:col-span-2 px-3 py-2 text-xs bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg text-[#162A47] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#1A7A62] focus:outline-none leading-relaxed"
                />
              </div>
            )}
          </div>

          {!draftBrand.brandName.trim() || !draftBrand.industryNiche.trim() ? (
            <p className="text-xs text-[#9A6324]">
              Lengkapi minimal <strong>Nama Brand</strong> dan <strong>Industri / Niche</strong> di
              formulir bawah agar riset Google tepat sasaran.
            </p>
          ) : (
            <p className="text-[11px] text-[#64748B]">
              Berlaku untuk Brand Brain lama maupun baru · Menggunakan pencarian Google real-time
              (3 kredit AI) · Otomatis membangun <strong>Arsitektur VP (1 Segmen = 1 VP, Kalkulator Biaya, 3 Alat Uji VP &amp; 4 Titik Temu)</strong> dan menghormati batas Knowledge Base ({currentDocsCount}/10 dokumen).
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex items-start gap-2.5 text-xs text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="space-y-4 bg-white border border-[#DCE9E3] rounded-2xl p-5 shadow-xs">
              {/* Executive Summary & Positioning Gap */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#162A47]">
                    <TrendingUp className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>Ringkasan Temuan Pasar</span>
                  </div>
                  <p className="text-xs text-[#334155] leading-relaxed">
                    {result.executiveSummary}
                  </p>
                </div>

                <div className="p-4 bg-[#F0F7F4] border border-[#C6E2D7] rounded-xl space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#1A7A62]">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Celah Positioning &amp; Peluang Utama</span>
                  </div>
                  <p className="text-xs text-[#1E3A34] leading-relaxed">
                    {result.positioningGapSummary}
                  </p>
                </div>
              </div>

              {result.dataCoverageNote && (
                <div className="px-3.5 py-2.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E]">
                  <strong>Catatan Cakupan Data Publik:</strong> {result.dataCoverageNote}
                </div>
              )}

              {/* Keyword Clusters by Search Intent */}
              {result.keywordClusters.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                    <Target className="w-4 h-4 text-[#E87D1E]" />
                    <span>Klaster Keyword &amp; Search Intent Google ({result.keywordClusters.length})</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {result.keywordClusters.map((cluster, idx) => (
                      <div
                        key={`${cluster.clusterName}-${idx}`}
                        className="p-3.5 bg-[#FDFBF8] border border-[#E6DFD5] rounded-xl space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-[#162A47]">
                            {cluster.clusterName}
                          </h4>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded border shrink-0 ${intentBadgeStyle(
                              cluster.intent
                            )}`}
                          >
                            {cluster.intent}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {cluster.keywords.map((kw, kIdx) => (
                            <span
                              key={`${kw}-${kIdx}`}
                              className="px-2 py-0.5 text-[11px] bg-white border border-[#E2E8F0] rounded text-[#334155]"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                        <p className="text-[11px] text-[#475569] leading-relaxed">
                          <strong className="text-[#162A47]">Sinyal Pencarian:</strong>{' '}
                          {cluster.searchDemandSignal}
                        </p>
                        <p className="text-[11px] text-[#1A7A62] leading-relaxed">
                          <strong>Peluang Konten:</strong> {cluster.contentOpportunity}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Real Buyer Sentiment, Praises & Objections */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                    <MessageSquareQuote className="w-4 h-4 text-[#1A7A62]" />
                    <span>Suara Pembeli Nyata (Ulasan, Keberatan &amp; Pemicu Beli)</span>
                  </div>
                  {result.buyerSentiment.ratingOrTrustSignal && (
                    <span className="text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] px-2.5 py-0.5 rounded">
                      {result.buyerSentiment.ratingOrTrustSignal}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3.5 bg-[#F8FCF9] border border-[#D4E9DC] rounded-xl space-y-1.5">
                    <div className="text-[11px] font-bold text-[#1A7A62] uppercase">
                      Yang Paling Dipuji Pembeli
                    </div>
                    <ul className="space-y-1 text-xs text-[#334155] list-disc pl-4">
                      {result.buyerSentiment.topPraises.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 bg-[#FFF9F5] border border-[#F6D5BE] rounded-xl space-y-1.5">
                    <div className="text-[11px] font-bold text-[#C65F0E] uppercase">
                      Keberatan &amp; FAQ Paling Sering
                    </div>
                    <ul className="space-y-1 text-xs text-[#334155] list-disc pl-4">
                      {result.buyerSentiment.realObjectionsAndFaqs.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 bg-[#F6F8FC] border border-[#D8E1EE] rounded-xl space-y-1.5">
                    <div className="text-[11px] font-bold text-[#1F3A5F] uppercase">
                      Pemicu Emosional Pembelian
                    </div>
                    <ul className="space-y-1 text-xs text-[#334155] list-disc pl-4">
                      {result.buyerSentiment.emotionalTriggers.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Competitor Gap Matrix */}
              {result.competitorMatrix.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#162A47]">
                    Peta Kompetitor &amp; Celah Diferensiasi ({result.competitorMatrix.length})
                  </div>
                  <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#FAF6F0] text-[#162A47] border-b border-[#E6DFD5]">
                          <th className="py-2.5 px-3 font-bold">Kompetitor</th>
                          <th className="py-2.5 px-3 font-bold">Kisaran Harga</th>
                          <th className="py-2.5 px-3 font-bold">Positioning Utama</th>
                          <th className="py-2.5 px-3 font-bold">Celah yang Bisa Dimenangkan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE9DF]">
                        {result.competitorMatrix.map((row, idx) => (
                          <tr key={`${row.name}-${idx}`} className="align-top">
                            <td className="py-2.5 px-3 font-semibold text-[#162A47] whitespace-nowrap">
                              {row.name}
                            </td>
                            <td className="py-2.5 px-3 text-[#475569] whitespace-nowrap">
                              {row.priceTier}
                            </td>
                            <td className="py-2.5 px-3 text-[#334155] leading-relaxed">
                              {row.corePositioning}
                            </td>
                            <td className="py-2.5 px-3 text-[#1A7A62] font-medium leading-relaxed">
                              {row.blindSpotOrGap}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Recommended Content Angles */}
              {result.recommendedContentAngles.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#162A47]">
                    Rekomendasi Ide Konten Berbasis Search Intent
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {result.recommendedContentAngles.map((angle, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#9A6324]">
                          <span>{angle.channel}</span>
                          <span className="text-[#64748B]">{angle.targetIntent}</span>
                        </div>
                        <div className="text-xs font-bold text-[#162A47]">{angle.title}</div>
                        <p className="text-[11px] text-[#475569] leading-relaxed">
                          {angle.whyItWins}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Grounding Sources */}
              {result.groundingSources.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-[#EFE9DF]">
                  <div className="text-[11px] font-bold text-[#64748B] uppercase">
                    Sumber Penelusuran Google Terverifikasi ({result.groundingSources.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.groundingSources.map((src, idx) => (
                      <a
                        key={`${src.uri}-${idx}`}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#1F3A5F] hover:text-[#1A7A62] bg-[#F4F7FB] hover:bg-[#EAF4F0] border border-[#DCE4F0] px-2.5 py-1 rounded-md transition-colors max-w-[260px]"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Client Verification Checklist [Wajib Diverifikasi Klien] & VP Summary */}
              {((result.clientVerificationChecklist && result.clientVerificationChecklist.length > 0) ||
                result.valuePropositionArchitecture) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                  {result.valuePropositionArchitecture && (
                    <div className="p-3.5 bg-indigo-50/50 border border-indigo-200 rounded-xl space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-indigo-900">
                          Arsitektur Value Proposition Siap Diterapkan
                        </span>
                        <span className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          3 Uji VP:{' '}
                          {computeOverallVpVerdict(
                            result.valuePropositionArchitecture.threeTestsCheck
                          )}
                        </span>
                      </div>
                      {result.valuePropositionArchitecture.segmentPropositions[0] && (
                        <p className="text-slate-700 leading-relaxed">
                          <strong>Contoh VP Segmen Utama:</strong>{' '}
                          {result.valuePropositionArchitecture.segmentPropositions[0].vpFormulaSentence}
                        </p>
                      )}
                      <p className="text-[11px] text-indigo-800">
                        Mencakup {result.valuePropositionArchitecture.segmentPropositions.length} segmen VP (1 Segmen = 1 VP), Kalkulator Biaya per Pemakaian, Batas Etika Klaim &amp; 4 Titik Temu Pembeli siap salin setelah Anda klik Terapkan.
                      </p>
                    </div>
                  )}

                  {result.clientVerificationChecklist &&
                    result.clientVerificationChecklist.length > 0 && (
                      <div className="p-3.5 bg-rose-50/60 border border-rose-200 rounded-xl space-y-1.5 text-xs">
                        <div className="font-bold text-rose-800">
                          Data [Wajib Diverifikasi Klien] (Anti-Klaim Palsu)
                        </div>
                        <ul className="space-y-1 text-[11px] text-rose-900 list-disc pl-4">
                          {result.clientVerificationChecklist.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>
              )}

              {/* Apply Actions */}
              <div className="p-4 bg-[#F4F9F7] border border-[#CBE0D6] rounded-xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#162A47]">
                    Simpan Hasil Riset + Arsitektur VP ke Brand Brain &amp; Knowledge Base
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeEnhancedUsp}
                      onChange={(e) => setIncludeEnhancedUsp(e.target.checked)}
                      className="rounded border-[#94A3B8] text-[#1A7A62] focus:ring-[#1A7A62]"
                    />
                    <span>Sekalian perbarui USP dengan versi tajam berbasis riset</span>
                  </label>
                </div>

                {includeEnhancedUsp && result.brandBrainEnrichment.suggestedEnhancedUsp && (
                  <div className="p-3 bg-white border border-[#DCE9E3] rounded-lg text-xs text-[#334155]">
                    <div className="text-[10px] font-bold uppercase text-[#1A7A62] mb-1">
                      Pratinjau USP Berbasis Riset
                    </div>
                    {result.brandBrainEnrichment.suggestedEnhancedUsp}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleApply('merge-all')}
                    className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg transition-colors"
                  >
                    {appliedMode === 'merge-all' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#FEF08A]" />
                    )}
                    <span>
                      {appliedMode === 'merge-all'
                        ? 'Tersimpan ke Brand Brain & Dokumen Riset'
                        : 'Terapkan ke Brand Brain & Simpan Dokumen Riset'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleApply('knowledge-only')}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#EAF4F0] border border-[#CBE0D6] rounded-lg transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>
                      {appliedMode === 'knowledge-only'
                        ? 'Tersimpan sebagai Dokumen Riset'
                        : 'Hanya Simpan sebagai Dokumen Riset'}
                    </span>
                  </button>

                  {appliedMode && (
                    <button
                      type="button"
                      onClick={onJumpToKnowledgeBase}
                      className="text-xs font-semibold text-[#1A7A62] hover:underline ml-auto"
                    >
                      Lihat di Brand Knowledge Base →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
