import { Check, Copy, Loader2, Play, PlusCircle } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { requestAgentRevision, requestSeoArticle } from '../lib/apiClient';
import { buildQueueItemFromSeo } from '../lib/exporters';
import type {
  BrandBrain,
  CampaignKit,
  ContentQueueItem,
  OutputLanguage,
  SeoContentOutput,
} from '../shared/marketingTypes';
import { RefineBar } from './RefineBar';

interface SeoStudioViewProps {
  activeBrand: BrandBrain;
  campaigns: CampaignKit[];
  onAddQueueItems: (items: ContentQueueItem[]) => void;
  onNotify: (message: string) => void;
}

const INTENT_OPTIONS = [
  'Informational (Edukasi & Panduan)',
  'Commercial Investigation (Perbandingan & Review)',
  'Transactional (Siap Beli / Promo)',
];

function deriveDefaultSeedKeyword(brand: BrandBrain, latestCampaign?: CampaignKit): string {
  if (latestCampaign?.seoContent?.seedKeyword?.trim()) {
    return latestCampaign.seoContent.seedKeyword.trim();
  }
  if (latestCampaign?.orchestratorBrief?.campaignName?.trim()) {
    return latestCampaign.orchestratorBrief.campaignName.trim();
  }
  if (latestCampaign?.goal?.trim()) {
    return latestCampaign.goal.trim();
  }
  const nicheCore = brand.industryNiche.split(/[(/–-]/)[0]?.trim();
  if (brand.defaultLanguage === 'en') {
    return nicheCore
      ? `best ${nicheCore.toLowerCase()} guide for ${brand.brandName}`
      : `${brand.brandName} benefits and buying guide`;
  }
  return nicheCore
    ? `manfaat dan cara memilih ${nicheCore.toLowerCase()} ${brand.brandName}`
    : `panduan lengkap dan manfaat ${brand.brandName}`;
}

function buildKeywordSuggestions(brand: BrandBrain, latestCampaign?: CampaignKit): string[] {
  const candidates: string[] = [];
  if (latestCampaign?.orchestratorBrief?.campaignName) {
    candidates.push(latestCampaign.orchestratorBrief.campaignName);
  }
  if (latestCampaign?.goal) {
    candidates.push(latestCampaign.goal);
  }
  if (latestCampaign?.marketResearch?.campaignAngles) {
    for (const angle of latestCampaign.marketResearch.campaignAngles.slice(0, 2)) {
      if (angle.angleTitle) candidates.push(angle.angleTitle);
    }
  }
  const nicheCore = brand.industryNiche.split(/[(/–-]/)[0]?.trim();
  if (nicheCore) {
    candidates.push(
      brand.defaultLanguage === 'en'
        ? `how to choose ${nicheCore.toLowerCase()}`
        : `cara memilih ${nicheCore.toLowerCase()} yang tepat`
    );
  }
  if (brand.targetAudience.corePainPoints[0]) {
    const shortPain = brand.targetAudience.corePainPoints[0].slice(0, 68).trim();
    candidates.push(shortPain);
  }

  return Array.from(
    new Set(candidates.map((c) => c.trim()).filter((c) => c.length > 3))
  ).slice(0, 4);
}

export function SeoStudioView({
  activeBrand,
  campaigns,
  onAddQueueItems,
  onNotify,
}: SeoStudioViewProps) {
  const brandCampaigns = useMemo(
    () => campaigns.filter((c) => c.brandId === activeBrand.id),
    [campaigns, activeBrand.id]
  );
  const latestCampaign = brandCampaigns[0];
  const latestCampaignWithSeo = useMemo(
    () => brandCampaigns.find((c) => Boolean(c.seoContent)),
    [brandCampaigns]
  );
  const keywordSuggestions = useMemo(
    () => buildKeywordSuggestions(activeBrand, latestCampaign),
    [activeBrand, latestCampaign]
  );

  const [seedKeyword, setSeedKeyword] = useState(() =>
    deriveDefaultSeedKeyword(activeBrand, latestCampaignWithSeo ?? latestCampaign)
  );
  const [searchIntent, setSearchIntent] = useState(INTENT_OPTIONS[0]);
  const [language, setLanguage] = useState<OutputLanguage>(activeBrand.defaultLanguage);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SeoContentOutput | null>(
    () => latestCampaignWithSeo?.seoContent ?? null
  );
  const [syncedFromCampaignName, setSyncedFromCampaignName] = useState<string | null>(
    () =>
      latestCampaignWithSeo?.seoContent
        ? latestCampaignWithSeo.orchestratorBrief?.campaignName || latestCampaignWithSeo.goal
        : null
  );
  const [revisionCount, setRevisionCount] = useState(0);
  const [isRevising, setIsRevising] = useState(false);
  const [revisionError, setRevisionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Auto-sync seed keyword, language, and existing Campaign Studio SEO article whenever activeBrand or its campaigns update
  useEffect(() => {
    const sourceCampaign = latestCampaignWithSeo ?? latestCampaign;
    setSeedKeyword(deriveDefaultSeedKeyword(activeBrand, sourceCampaign));
    setLanguage(activeBrand.defaultLanguage);
    setError(null);
    setRevisionError(null);
    setRevisionCount(0);

    if (latestCampaignWithSeo?.seoContent) {
      setResult(latestCampaignWithSeo.seoContent);
      setSyncedFromCampaignName(
        latestCampaignWithSeo.orchestratorBrief?.campaignName || latestCampaignWithSeo.goal
      );
    } else {
      setResult(null);
      setSyncedFromCampaignName(null);
    }
  }, [activeBrand.id, activeBrand.updatedAt, latestCampaign?.id, latestCampaignWithSeo?.id]);

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    if (!seedKeyword.trim() || isGenerating) return;
    setIsGenerating(true);
    setError(null);

    try {
      const campaignContext = latestCampaign
        ? [
            `Campaign Goal: ${latestCampaign.goal}`,
            latestCampaign.orchestratorBrief?.corePositioning
              ? `Core Positioning: ${latestCampaign.orchestratorBrief.corePositioning}`
              : '',
            latestCampaign.orchestratorBrief?.agentDirectives?.seoWriter
              ? `Orchestrator SEO Directive: ${latestCampaign.orchestratorBrief.agentDirectives.seoWriter}`
              : '',
          ]
            .filter(Boolean)
            .join('\n')
        : undefined;

      const res = await requestSeoArticle({
        brand: activeBrand,
        seedKeyword: seedKeyword.trim(),
        searchIntent,
        campaignContext,
        language,
      });
      setResult(res.data);
      setSyncedFromCampaignName(null);
      setRevisionCount(0);
      onNotify(`Artikel SEO "${res.data.metaTags.titleTag}" selesai ditulis.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat artikel SEO.');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleRevise(feedback: string) {
    if (!result) return;
    setIsRevising(true);
    setRevisionError(null);
    try {
      const res = await requestAgentRevision<SeoContentOutput>({
        agent: 'seo',
        brand: activeBrand,
        language,
        previousOutput: result,
        feedback,
        campaignContext: `Seed Keyword: ${seedKeyword}, Search Intent: ${searchIntent}`,
      });
      setResult(res.data);
      setRevisionCount((c) => c + 1);
      onNotify('Revisi artikel SEO selesai diterapkan.');
    } catch (err) {
      setRevisionError(err instanceof Error ? err.message : 'Gagal merevisi artikel SEO.');
    } finally {
      setIsRevising(false);
    }
  }

  const wordCount = result
    ? result.fullArticleMarkdown.trim().split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-6 py-5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            SEO & Blog Writer Agent
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Agent 4 (<span className="font-mono text-xs text-[#5EEAD4]">gemini-4-hydrogen · Fast</span>) — menghasilkan klaster keyword, meta tags SERP, kerangka heading, dan artikel SEO panjang siap terbit untuk{' '}
            <strong className="font-semibold text-[#F59E3F]">{activeBrand.brandName}</strong>.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="p-6 space-y-4">
          {(latestCampaign || syncedFromCampaignName) && (
            <div className="px-3.5 py-2.5 bg-[#FAF6F0] border border-[#1A7A62]/35 rounded-lg text-xs text-[#162A47] flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-[#1A7A62]">Sinkron dengan Campaign Studio:</strong>{' '}
                {syncedFromCampaignName ? (
                  <>
                    Menampilkan artikel SEO dari kampanye{' '}
                    <span className="font-semibold">"{syncedFromCampaignName}"</span>. Anda bisa langsung revisi di bawah atau tulis artikel baru dengan keyword lain.
                  </>
                ) : (
                  <>
                    Konteks brief kampanye{' '}
                    <span className="font-semibold">
                      "{latestCampaign?.orchestratorBrief?.campaignName || latestCampaign?.goal}"
                    </span>{' '}
                    otomatis diwariskan ke artikel SEO yang Anda buat di sini.
                  </>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="seo-seed" className="block text-sm font-semibold text-[#162A47] mb-1.5">
                Seed Keyword Utama
              </label>
              <input
                id="seo-seed"
                type="text"
                required
                disabled={isGenerating}
                value={seedKeyword}
                onChange={(e) => setSeedKeyword(e.target.value)}
                placeholder={`Contoh: manfaat ${activeBrand.brandName} atau panduan ${activeBrand.industryNiche}`}
                className="w-full h-11 px-3.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
              {keywordSuggestions.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                  <span className="font-medium text-[#475569]">Saran dari Brand &amp; Campaign:</span>
                  {keywordSuggestions.map((kw, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => setSeedKeyword(kw)}
                      className="text-left text-[#1A7A62] hover:text-[#14634F] hover:underline font-medium"
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="seo-intent" className="block text-sm font-semibold text-[#162A47] mb-1.5">
                Search Intent
              </label>
              <select
                id="seo-intent"
                value={searchIntent}
                disabled={isGenerating}
                onChange={(e) => setSearchIntent(e.target.value)}
                className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              >
                {INTENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-1 p-1 bg-[#F7F3EC] border border-[#E6DFD5] rounded-lg h-10">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`px-3 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  language === 'id' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                }`}
              >
                Bahasa Indonesia
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  language === 'en' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                }`}
              >
                English
              </button>
            </div>

            <button
              type="submit"
              disabled={isGenerating || !seedKeyword.trim()}
              className="inline-flex items-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menulis Artikel SEO...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Generate Klaster & Artikel</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#DF5B42]" role="alert">
              {error}
            </p>
          )}
        </form>
      </section>

      {result && (
        <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-6 shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E6DFD5]">
            <div className="space-y-1 max-w-2xl">
              <div className="text-xs font-mono text-[#1A7A62]">
                https://{activeBrand.brandName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com/blog/
                {result.metaTags.slug}
              </div>
              <h2 className="text-lg font-bold text-[#162A47] leading-snug">
                {result.metaTags.titleTag}
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                {result.metaTags.metaDescription}
              </p>
              <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono tabular-nums pt-1">
                <span>Title: {result.metaTags.titleTag.length} char</span>
                <span aria-hidden="true">·</span>
                <span>Meta: {result.metaTags.metaDescription.length} char</span>
                <span aria-hidden="true">·</span>
                <span>{wordCount} kata</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(result.fullArticleMarkdown);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#1A7A62]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Disalin' : 'Salin Markdown'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddQueueItems([
                    buildQueueItemFromSeo(result, {
                      brandName: activeBrand.brandName,
                      revisionCount,
                    }),
                  ]);
                  onNotify('Artikel SEO ditambahkan ke Content Queue.');
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Simpan ke Queue</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-bold text-[#162A47] mb-3">
                Topical Keyword Clusters
              </h3>
              <div className="space-y-3">
                {result.keywordClusters.map((cluster, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 bg-white border rounded-xl ${
                      idx % 2 === 0 ? 'border-[#1A7A62]/45' : 'border-[#E87D1E]/55'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#162A47] mb-1">
                      {cluster.clusterName}
                    </div>
                    <div className="text-xs font-mono text-[#475569] leading-relaxed">
                      {cluster.keywords.join(' · ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#162A47] mb-3">
                Struktur Heading (Outline)
              </h3>
              <ul className="space-y-1.5 p-4 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-xl text-xs text-[#334155] font-mono">
                {result.outline.map((heading, idx) => (
                  <li key={idx}>{heading}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E6DFD5]">
            <h3 className="text-sm font-bold text-[#162A47] mb-3">
              Full-Length SEO Article (Markdown)
            </h3>
            <div className="p-5 bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-xl max-h-[540px] overflow-y-auto">
              <pre className="whitespace-pre-wrap font-sans text-sm text-[#162A47] leading-relaxed">
                {result.fullArticleMarkdown}
              </pre>
            </div>
          </div>

          <RefineBar
            agentLabel="SEO & Blog Writer"
            revisionCount={revisionCount}
            isRevising={isRevising}
            error={revisionError}
            suggestions={[
              'Tambahkan bagian FAQ berorientasi Featured Snippet Google',
              'Buat gaya tulisan lebih praktis dengan checklist langkah demi langkah',
              'Perpanjang bagian perbandingan dan perkuat CTA ke produk kami',
            ]}
            onRevise={handleRevise}
          />
        </div>
      )}
    </div>
  );
}
