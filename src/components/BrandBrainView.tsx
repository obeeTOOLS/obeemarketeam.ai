import { ArrowDown, Check, Code2, Globe, Loader2, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { requestBrandBrainUrlIngest } from '../lib/apiClient';
import {
  BRAND_BRAIN_PRESETS,
  type BrandBrain,
  type OutputLanguage,
} from '../shared/marketingTypes';

interface BrandBrainViewProps {
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  onSelectBrand: (id: string) => void;
  onSaveBrand: (updated: BrandBrain) => void;
  onCreateBrand: (brand: BrandBrain) => void;
  onDeleteBrand: (id: string) => void;
  onNotify: (message: string) => void;
}

function linesToArray(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function commaToArray(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function detectSocialPlatformName(rawUrl: string): string | null {
  const trimmed = rawUrl.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.includes('instagram.com')) return 'Instagram';
  if (trimmed.includes('tiktok.com')) return 'TikTok';
  if (trimmed.includes('facebook.com') || trimmed.includes('fb.com')) return 'Facebook';
  if (trimmed.includes('linkedin.com')) return 'LinkedIn';
  if (trimmed.includes('threads.net') || trimmed.includes('threads.com')) return 'Threads';
  if (trimmed.includes('x.com/') || trimmed.includes('twitter.com')) return 'X / Twitter';
  if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) return 'YouTube';
  return null;
}

export function BrandBrainView({
  brands,
  activeBrand,
  onSelectBrand,
  onSaveBrand,
  onCreateBrand,
  onDeleteBrand,
  onNotify,
}: BrandBrainViewProps) {
  const [brandName, setBrandName] = useState(activeBrand.brandName);
  const [industryNiche, setIndustryNiche] = useState(activeBrand.industryNiche);
  const [productDetails, setProductDetails] = useState(activeBrand.productDetails);
  const [usp, setUsp] = useState(activeBrand.usp);
  const [demographics, setDemographics] = useState(activeBrand.targetAudience.demographics);
  const [psychographics, setPsychographics] = useState(activeBrand.targetAudience.psychographics);
  const [painPointsText, setPainPointsText] = useState(
    activeBrand.targetAudience.corePainPoints.join('\n')
  );
  const [toneStyle, setToneStyle] = useState(activeBrand.toneOfVoice.style);
  const [doUseText, setDoUseText] = useState(activeBrand.toneOfVoice.doUse.join('\n'));
  const [avoidWordsText, setAvoidWordsText] = useState(
    activeBrand.toneOfVoice.avoidWords.join(', ')
  );
  const [competitorsText, setCompetitorsText] = useState(activeBrand.competitors.join(', '));
  const [defaultLanguage, setDefaultLanguage] = useState<OutputLanguage>(
    activeBrand.defaultLanguage
  );
  const [showJsonPreview, setShowJsonPreview] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [ingestBrandUrl, setIngestBrandUrl] = useState('');
  const [competitorUrlList, setCompetitorUrlList] = useState<string[]>([]);
  const [competitorDraftUrl, setCompetitorDraftUrl] = useState('');
  const [ingestSocialSnippet, setIngestSocialSnippet] = useState('');
  const [showSocialSnippetBox, setShowSocialSnippetBox] = useState(false);
  const [ingestTargetMode, setIngestTargetMode] = useState<'new' | 'overwrite'>('new');
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [ingestResultBanner, setIngestResultBanner] = useState<{
    brandId: string;
    brandName: string;
    notes: string;
  } | null>(null);

  const formSectionRef = useRef<HTMLFormElement | null>(null);
  const socialSnippetRef = useRef<HTMLTextAreaElement | null>(null);

  const detectedSocialPlatform = detectSocialPlatformName(ingestBrandUrl);
  const snippetBoxVisible = showSocialSnippetBox || Boolean(detectedSocialPlatform);
  const canRunIngest =
    !isIngesting &&
    (ingestBrandUrl.trim().length > 0 || ingestSocialSnippet.trim().length >= 25);

  useEffect(() => {
    setBrandName(activeBrand.brandName);
    setIndustryNiche(activeBrand.industryNiche);
    setProductDetails(activeBrand.productDetails);
    setUsp(activeBrand.usp);
    setDemographics(activeBrand.targetAudience.demographics);
    setPsychographics(activeBrand.targetAudience.psychographics);
    setPainPointsText(activeBrand.targetAudience.corePainPoints.join('\n'));
    setToneStyle(activeBrand.toneOfVoice.style);
    setDoUseText(activeBrand.toneOfVoice.doUse.join('\n'));
    setAvoidWordsText(activeBrand.toneOfVoice.avoidWords.join(', '));
    setCompetitorsText(activeBrand.competitors.join(', '));
    setDefaultLanguage(activeBrand.defaultLanguage);
    setJustSaved(false);
  }, [activeBrand.id, activeBrand.updatedAt]);

  function buildDraftBrand(): BrandBrain {
    return {
      id: activeBrand.id,
      brandName: brandName.trim() || 'Brand Tanpa Nama',
      industryNiche: industryNiche.trim(),
      productDetails: productDetails.trim(),
      usp: usp.trim(),
      targetAudience: {
        demographics: demographics.trim(),
        psychographics: psychographics.trim(),
        corePainPoints: linesToArray(painPointsText),
      },
      toneOfVoice: {
        style: toneStyle.trim(),
        doUse: linesToArray(doUseText),
        avoidWords: commaToArray(avoidWordsText),
      },
      competitors: commaToArray(competitorsText),
      defaultLanguage,
      updatedAt: new Date().toISOString(),
    };
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    const updated = buildDraftBrand();
    onSaveBrand(updated);
    setJustSaved(true);
    onNotify(`Brand Brain "${updated.brandName}" disimpan dan aktif untuk semua agen.`);
    setTimeout(() => setJustSaved(false), 2500);
  }

  function handleCreateNewBrand() {
    const newBrand: BrandBrain = {
      id: `brand_${Date.now()}`,
      brandName: 'Brand Baru',
      industryNiche: 'DTC / SaaS / Layanan Profesional',
      productDetails: '',
      usp: '',
      targetAudience: {
        demographics: '',
        psychographics: '',
        corePainPoints: [],
      },
      toneOfVoice: {
        style: 'Jelas, persuasif, natural, tanpa klaim berlebihan',
        doUse: ['Fakta spesifik', 'Bahasa langsung ke inti masalah'],
        avoidWords: ['Ajaib', '100% pasti'],
      },
      competitors: [],
      defaultLanguage: 'id',
      updatedAt: new Date().toISOString(),
    };
    onCreateBrand(newBrand);
    onNotify('Profil Brand Brain baru dibuat. Silakan isi detail merek Anda.');
  }

  function handleLoadPreset(preset: BrandBrain) {
    setBrandName(preset.brandName);
    setIndustryNiche(preset.industryNiche);
    setProductDetails(preset.productDetails);
    setUsp(preset.usp);
    setDemographics(preset.targetAudience.demographics);
    setPsychographics(preset.targetAudience.psychographics);
    setPainPointsText(preset.targetAudience.corePainPoints.join('\n'));
    setToneStyle(preset.toneOfVoice.style);
    setDoUseText(preset.toneOfVoice.doUse.join('\n'));
    setAvoidWordsText(preset.toneOfVoice.avoidWords.join(', '));
    setCompetitorsText(preset.competitors.join(', '));
    setDefaultLanguage(preset.defaultLanguage);
    setIngestResultBanner(null);
    onNotify(`Template "${preset.brandName}" dimuat ke form. Klik Simpan Brand Brain untuk menerapkan.`);
  }

  function splitUrlCandidates(raw: string): string[] {
    return raw
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function handleAddCompetitorUrls(rawInput?: string) {
    const source = rawInput ?? competitorDraftUrl;
    const incoming = splitUrlCandidates(source);
    if (incoming.length === 0) return;

    setCompetitorUrlList((prev) => {
      const merged = [...prev];
      for (const candidate of incoming) {
        if (merged.length >= 8) break;
        if (!merged.some((existing) => existing.toLowerCase() === candidate.toLowerCase())) {
          merged.push(candidate);
        }
      }
      return merged;
    });
    setCompetitorDraftUrl('');
  }

  function handleCompetitorKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCompetitorUrls();
    }
  }

  function handleRemoveCompetitorUrl(index: number) {
    setCompetitorUrlList((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleUrlIngest() {
    if (!canRunIngest) return;
    setIsIngesting(true);
    setIngestError(null);
    setIngestResultBanner(null);

    try {
      // Include any pending typed URL in the competitor input even if the user didn't click "+ Tambah" first
      const pendingCompetitors = splitUrlCandidates(competitorDraftUrl);
      const mergedCompetitors = Array.from(
        new Set([...competitorUrlList, ...pendingCompetitors])
      ).slice(0, 8);
      if (pendingCompetitors.length > 0) {
        setCompetitorUrlList(mergedCompetitors);
        setCompetitorDraftUrl('');
      }

      const res = await requestBrandBrainUrlIngest({
        brandUrl: ingestBrandUrl.trim() || undefined,
        competitorUrls: mergedCompetitors,
        socialSnippet: ingestSocialSnippet.trim() || undefined,
        language: defaultLanguage,
      });
      const extracted = res.data;

      const isBlankNewProfile =
        activeBrand.brandName === 'Brand Baru' && !activeBrand.productDetails.trim();
      const shouldOverwrite = ingestTargetMode === 'overwrite' || isBlankNewProfile;
      const targetBrandId = shouldOverwrite ? activeBrand.id : `brand_${Date.now()}`;

      const safePainPoints = Array.isArray(extracted.targetAudience?.corePainPoints)
        ? extracted.targetAudience.corePainPoints.filter(Boolean)
        : [];
      const safeDoUse = Array.isArray(extracted.toneOfVoice?.doUse)
        ? extracted.toneOfVoice.doUse.filter(Boolean)
        : [];
      const safeAvoidWords = Array.isArray(extracted.toneOfVoice?.avoidWords)
        ? extracted.toneOfVoice.avoidWords.filter(Boolean)
        : [];
      const safeCompetitors = Array.isArray(extracted.competitors)
        ? extracted.competitors.filter(Boolean)
        : [];
      const safeLang: OutputLanguage = extracted.defaultLanguage === 'en' ? 'en' : 'id';

      const appliedBrand: BrandBrain = {
        id: targetBrandId,
        brandName: (extracted.brandName || '').trim() || 'Brand Hasil Ekstraksi',
        industryNiche: (extracted.industryNiche || '').trim(),
        productDetails: (extracted.productDetails || '').trim(),
        usp: (extracted.usp || '').trim(),
        targetAudience: {
          demographics: (extracted.targetAudience?.demographics || '').trim(),
          psychographics: (extracted.targetAudience?.psychographics || '').trim(),
          corePainPoints: safePainPoints,
        },
        toneOfVoice: {
          style: (extracted.toneOfVoice?.style || '').trim(),
          doUse: safeDoUse,
          avoidWords: safeAvoidWords,
        },
        competitors: safeCompetitors,
        defaultLanguage: safeLang,
        updatedAt: new Date().toISOString(),
      };

      // Update local form immediately AND persist directly into Brand Brain list so sections 01-03 + top brand selector stay synced
      setBrandName(appliedBrand.brandName);
      setIndustryNiche(appliedBrand.industryNiche);
      setProductDetails(appliedBrand.productDetails);
      setUsp(appliedBrand.usp);
      setDemographics(appliedBrand.targetAudience.demographics);
      setPsychographics(appliedBrand.targetAudience.psychographics);
      setPainPointsText(appliedBrand.targetAudience.corePainPoints.join('\n'));
      setToneStyle(appliedBrand.toneOfVoice.style);
      setDoUseText(appliedBrand.toneOfVoice.doUse.join('\n'));
      setAvoidWordsText(appliedBrand.toneOfVoice.avoidWords.join(', '));
      setCompetitorsText(appliedBrand.competitors.join(', '));
      setDefaultLanguage(appliedBrand.defaultLanguage);

      if (shouldOverwrite) {
        onSaveBrand(appliedBrand);
      } else {
        onCreateBrand(appliedBrand);
      }

      setIngestResultBanner({
        brandId: appliedBrand.id,
        brandName: appliedBrand.brandName,
        notes:
          extracted.extractionNotes ||
          'Profil merek berhasil diekstrak dan langsung diterapkan ke bagian 01–03 di bawah.',
      });
      onNotify(
        `Profil "${appliedBrand.brandName}" otomatis diterapkan ke form 01–03 dan aktif untuk seluruh agen AI.`
      );
    } catch (err) {
      setIngestError(
        err instanceof Error ? err.message : 'Gagal mengekstrak informasi merek.'
      );
    } finally {
      setIsIngesting(false);
    }
  }

  const draftPreview = buildDraftBrand();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Main Ecosystem Navy-Header Card */}
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Brand Brain (Knowledge Base)
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              Konfigurasi konteks merek tunggal yang otomatis diwariskan ke Orchestrator dan seluruh 5 agen spesialis agar suara, USP, serta pantangan kata selalu konsisten.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowJsonPreview((prev) => !prev)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{showJsonPreview ? 'Tutup JSON' : 'Lihat JSON'}</span>
            </button>
            <button
              type="button"
              onClick={handleCreateNewBrand}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Brand</span>
            </button>
          </div>
        </div>

        {/* Profile Selector Strip */}
        <div className="px-6 py-3.5 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {brands.map((b) => {
              const active = b.id === activeBrand.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBrand(b.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#162A47] text-white'
                      : 'bg-white text-[#162A47] border border-[#DDD4C7] hover:bg-[#F2EAE0]'
                  }`}
                >
                  {b.brandName}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
            <span>Muat contoh cepat:</span>
            {BRAND_BRAIN_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A7A62] hover:text-[#14634F] hover:underline whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{preset.brandName}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Auto-Ingest Brand Brain from Website / Social Media Panel */}
        <div className="p-6 bg-white border-b border-[#E6DFD5] space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Globe className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-[#162A47]">
                  Auto-Ingest Brand Brain dari Website / Media Sosial
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Mendukung URL website, Linktree, marketplace, serta akun Instagram/TikTok. Untuk media sosial, AI otomatis beralih ke riset Google Search publik dan dapat diperkuat dengan Bio & contoh caption.
                </p>
              </div>
            </div>

            {!detectedSocialPlatform && (
              <button
                type="button"
                onClick={() => setShowSocialSnippetBox((prev) => !prev)}
                className="text-xs font-semibold text-[#1A7A62] hover:text-[#14634F] hover:underline whitespace-nowrap shrink-0 self-start"
              >
                {showSocialSnippetBox
                  ? 'Sembunyikan Bio & Caption'
                  : '+ Tempel Bio / Contoh Caption'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-9">
              <label htmlFor="ingest-brand-url" className="block text-xs font-semibold text-[#475569] mb-1">
                URL Website atau Profil Media Sosial Brand Utama
              </label>
              <input
                id="ingest-brand-url"
                type="text"
                disabled={isIngesting}
                value={ingestBrandUrl}
                onChange={(e) => setIngestBrandUrl(e.target.value)}
                placeholder="https://brandanda.com atau https://instagram.com/brandanda"
                className="w-full h-10 px-3 text-sm text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#1A7A62] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="button"
                disabled={!canRunIngest}
                onClick={handleUrlIngest}
                className="w-full inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                {isIngesting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menganalisis...</span>
                  </>
                ) : (
                  <span>Ekstrak &amp; Diferensiasi</span>
                )}
              </button>
            </div>
          </div>

          {/* Dynamic Multi-Competitor Links Manager (up to 8 links) */}
          <div className="p-3.5 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ingest-comp-draft" className="text-xs font-semibold text-[#162A47]">
                Daftar Link Kompetitor untuk Analisis Diferensiasi (Opsional, maks. 8 link)
              </label>
              <span className="font-mono text-xs text-[#64748B] tabular-nums">
                {competitorUrlList.length} / 8 kompetitor
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="ingest-comp-draft"
                type="text"
                disabled={isIngesting || competitorUrlList.length >= 8}
                value={competitorDraftUrl}
                onChange={(e) => setCompetitorDraftUrl(e.target.value)}
                onKeyDown={handleCompetitorKeyDown}
                placeholder="Tempel link website, Instagram, atau TikTok kompetitor lalu klik + Tambah (bisa tempel beberapa sekaligus pisah koma)"
                className="flex-1 h-9 px-3 text-xs sm:text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                disabled={
                  isIngesting ||
                  competitorUrlList.length >= 8 ||
                  !competitorDraftUrl.trim()
                }
                onClick={() => handleAddCompetitorUrls()}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kompetitor</span>
              </button>
            </div>

            {competitorUrlList.length > 0 && (
              <div className="divide-y divide-[#E6DFD5] bg-white border border-[#E6DFD5] rounded-lg overflow-hidden">
                {competitorUrlList.map((url, idx) => {
                  const platform = detectSocialPlatformName(url) ?? 'Website';
                  return (
                    <div
                      key={`${url}-${idx}`}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#1A7A62] shrink-0">
                          [{platform}]
                        </span>
                        <span className="text-[#162A47] truncate">{url}</span>
                      </div>
                      <button
                        type="button"
                        disabled={isIngesting}
                        onClick={() => handleRemoveCompetitorUrl(idx)}
                        aria-label={`Hapus kompetitor ${idx + 1}`}
                        className="p-1 text-[#64748B] hover:text-[#DF5B42] rounded transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {detectedSocialPlatform && (
            <div className="px-3.5 py-2.5 bg-[#FFF8F1] border border-[#E87D1E]/60 rounded-lg text-xs text-[#162A47] leading-relaxed">
              <strong className="text-[#D26D14]">
                Link {detectedSocialPlatform} terdeteksi (Sangat Disarankan Isi Bio/Info Produk):
              </strong>{' '}
              {detectedSocialPlatform} membatasi pembacaan bio &amp; postingan secara otomatis oleh server luar. Tempel <strong>Bio profil + 1–2 kalimat jenis produk</strong> (mis. produk utama, bahan, harga) di kotak bawah agar AI tidak salah menebak kategori bisnis dari nama akun.
            </div>
          )}

          {snippetBoxVisible && (
            <div>
              <label
                htmlFor="ingest-social-snippet"
                className="block text-xs font-semibold text-[#162A47] mb-1"
              >
                {detectedSocialPlatform
                  ? `Bio Profil & Info Produk Singkat (Sangat Disarankan untuk ${detectedSocialPlatform})`
                  : 'Bio Profil & 2–3 Contoh Caption / Info Produk (Opsional — bisa dipakai meski tanpa website)'}
              </label>
              <textarea
                ref={socialSnippetRef}
                id="ingest-social-snippet"
                rows={3}
                disabled={isIngesting}
                value={ingestSocialSnippet}
                onChange={(e) => setIngestSocialSnippet(e.target.value)}
                placeholder="Contoh: Teh celup herbal bunga rosella & bunga telang 100% alami tanpa pengawet, isi 15 tea bag Rp35.000. Tempel juga bio IG atau 1–2 contoh caption terbaik Anda..."
                className={`w-full px-3 py-2 text-xs sm:text-sm text-[#162A47] rounded-lg focus:bg-white focus:border-[#1A7A62] focus:outline-none leading-relaxed ${
                  detectedSocialPlatform && !ingestSocialSnippet.trim()
                    ? 'bg-white border-2 border-[#E87D1E]/75'
                    : 'bg-[#FAF6F0]/60 border border-[#DDD4C7]'
                }`}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs text-[#475569]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-semibold text-[#162A47]">Target simpan hasil ekstraksi:</span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="ingest-target-mode"
                  checked={ingestTargetMode === 'new'}
                  onChange={() => setIngestTargetMode('new')}
                  disabled={isIngesting}
                  className="accent-[#1A7A62]"
                />
                <span>Buat profil brand baru &amp; langsung aktifkan</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="ingest-target-mode"
                  checked={ingestTargetMode === 'overwrite'}
                  onChange={() => setIngestTargetMode('overwrite')}
                  disabled={isIngesting}
                  className="accent-[#1A7A62]"
                />
                <span>Timpa profil aktif ({activeBrand.brandName})</span>
              </label>
            </div>
          </div>

          {ingestResultBanner && ingestResultBanner.brandId === activeBrand.id && (() => {
            const isLimitedWarning =
              ingestResultBanner.notes.includes('DATA MEDIA SOSIAL TERBATAS') ||
              ingestResultBanner.notes.includes('DATA_PUBLIK_TERBATAS');
            return (
              <div
                className={`p-3.5 rounded-lg text-xs text-[#162A47] space-y-2 border ${
                  isLimitedWarning
                    ? 'bg-[#FFF8F1] border-[#E87D1E]/70'
                    : 'bg-[#FAF6F0] border-[#1A7A62]/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`font-semibold ${isLimitedWarning ? 'text-[#D26D14]' : 'text-[#1A7A62]'}`}>
                    {isLimitedWarning
                      ? `Data publik terbatas untuk ${ingestResultBanner.brandName} — lengkapi Bio/Info Produk agar hasil akurat`
                      : `Berhasil diterapkan & disimpan ke profil aktif: ${ingestResultBanner.brandName}`}
                  </p>
                  <div className="flex items-center gap-3">
                    {isLimitedWarning && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowSocialSnippetBox(true);
                          setIngestTargetMode('overwrite');
                          setTimeout(() => socialSnippetRef.current?.focus(), 50);
                        }}
                        className="text-xs font-semibold text-[#D26D14] hover:underline whitespace-nowrap"
                      >
                        Isi Bio &amp; Ekstrak Ulang
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#162A47] hover:text-[#1A7A62] underline whitespace-nowrap"
                    >
                      <span>Lihat Data 01–03 di Bawah</span>
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-[#334155] leading-relaxed">
                  <strong className="text-[#162A47]">Ringkasan Ekstraksi:</strong>{' '}
                  {ingestResultBanner.notes}
                </p>
              </div>
            );
          })()}

          {ingestError && (
            <p className="text-xs font-medium text-[#DF5B42]" role="alert">
              {ingestError}
            </p>
          )}
        </div>

        {showJsonPreview && (
          <div className="p-6 bg-[#F7F3EC] border-b border-[#E6DFD5]">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-sm font-semibold text-[#162A47]">
                Live Brand Brain JSON Payload
              </h2>
              <span className="font-mono text-xs text-[#64748B]">
                Injeksi otomatis ke semua agen AI
              </span>
            </div>
            <pre className="p-4 bg-white border border-[#E6DFD5] rounded-xl text-xs font-mono text-[#162A47] overflow-x-auto leading-relaxed">
              {JSON.stringify(draftPreview, null, 2)}
            </pre>
          </div>
        )}

        <form ref={formSectionRef} onSubmit={handleSave} className="divide-y divide-[#E6DFD5]">
          {/* Section 1 */}
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="w-7 h-1.5 rounded-full bg-[#1A7A62]" />
              <div>
                <h2 className="text-base font-bold text-[#162A47]">
                  01. Identitas Merek & Proposisi Nilai
                </h2>
                <p className="text-xs text-[#64748B]">
                  Detail produk dan USP menjadi landasan utama untuk sudut pandang iklan dan copywriting.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="bb-name" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Nama Brand
                </label>
                <input
                  id="bb-name"
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Contoh: NusaSkin Lab"
                  className="w-full h-10 px-3.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="bb-niche" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Industri / Niche
                </label>
                <input
                  id="bb-niche"
                  type="text"
                  required
                  value={industryNiche}
                  onChange={(e) => setIndustryNiche(e.target.value)}
                  placeholder="Contoh: Skincare Barrier Repair Lokal (DTC)"
                  className="w-full h-10 px-3.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bb-product" className="block text-sm font-medium text-[#162A47] mb-1.5">
                Detail Produk / Layanan & Harga
              </label>
              <textarea
                id="bb-product"
                rows={3}
                required
                value={productDetails}
                onChange={(e) => setProductDetails(e.target.value)}
                placeholder="Jelaskan fitur utama, kemasan/paket, sertifikasi, kisaran harga, dan manfaat utama..."
                className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
              />
            </div>

            <div>
              <label htmlFor="bb-usp" className="block text-sm font-medium text-[#162A47] mb-1.5">
                Unique Selling Proposition (USP)
              </label>
              <textarea
                id="bb-usp"
                rows={2}
                required
                value={usp}
                onChange={(e) => setUsp(e.target.value)}
                placeholder="Apa keunggulan paling nyata yang membedakan produk Anda dari kompetitor?"
                className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
              />
            </div>
          </div>

          {/* Section 2 */}
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="w-7 h-1.5 rounded-full bg-[#E87D1E]" />
              <div>
                <h2 className="text-base font-bold text-[#162A47]">
                  02. Target Audiens & Peta Kompetitor
                </h2>
                <p className="text-xs text-[#64748B]">
                  Dipakai langsung oleh Market Researcher & Performance Ads Specialist untuk menyusun persona dan targeting.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="bb-demo" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Demografi Audiens
                </label>
                <textarea
                  id="bb-demo"
                  rows={2}
                  value={demographics}
                  onChange={(e) => setDemographics(e.target.value)}
                  placeholder="Usia, lokasi, profesi, segmen ekonomi..."
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="bb-psycho" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Psikografi & Kebiasaan Belanja
                </label>
                <textarea
                  id="bb-psycho"
                  rows={2}
                  value={psychographics}
                  onChange={(e) => setPsychographics(e.target.value)}
                  placeholder="Nilai yang dianut, keraguan utama, preferensi konten..."
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="bb-pains" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Core Pain Points (1 poin per baris)
                </label>
                <textarea
                  id="bb-pains"
                  rows={4}
                  value={painPointsText}
                  onChange={(e) => setPainPointsText(e.target.value)}
                  placeholder="Masalah utama 1&#10;Masalah utama 2&#10;Masalah utama 3"
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                />
              </div>

              <div>
                <label htmlFor="bb-comp" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Kompetitor Utama (pisahkan dengan koma)
                </label>
                <textarea
                  id="bb-comp"
                  rows={4}
                  value={competitorsText}
                  onChange={(e) => setCompetitorsText(e.target.value)}
                  placeholder="Kompetitor A, Kompetitor B, https://kompetitor.com"
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                />
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="w-7 h-1.5 rounded-full bg-[#1A7A62]" />
              <div>
                <h2 className="text-base font-bold text-[#162A47]">
                  03. Tone of Voice & Aturan Bahasa
                </h2>
                <p className="text-xs text-[#64748B]">
                  Mengunci gaya penulisan Copywriter, Ads Specialist, dan SEO Writer agar tidak terdengar kaku atau generik.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2">
                <label htmlFor="bb-tone" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Karakter Suara Merek (Tone of Voice)
                </label>
                <input
                  id="bb-tone"
                  type="text"
                  value={toneStyle}
                  onChange={(e) => setToneStyle(e.target.value)}
                  placeholder="Contoh: Cerdas, hangat, berbasis data, langsung ke solusi"
                  className="w-full h-10 px-3.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Bahasa Output Default
                </span>
                <div className="flex items-center gap-1 p-1 bg-[#F7F3EC] border border-[#E6DFD5] rounded-lg h-10">
                  <button
                    type="button"
                    onClick={() => setDefaultLanguage('id')}
                    className={`flex-1 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      defaultLanguage === 'id'
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    Bahasa Indonesia
                  </button>
                  <button
                    type="button"
                    onClick={() => setDefaultLanguage('en')}
                    className={`flex-1 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      defaultLanguage === 'en'
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="bb-do" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Panduan Wajib Dipakai (1 poin per baris)
                </label>
                <textarea
                  id="bb-do"
                  rows={3}
                  value={doUseText}
                  onChange={(e) => setDoUseText(e.target.value)}
                  placeholder="Gunakan angka spesifik&#10;Bahasa percakapan natural"
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="bb-avoid" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Kata Pantangan / Dilarang (pisahkan koma)
                </label>
                <textarea
                  id="bb-avoid"
                  rows={3}
                  value={avoidWordsText}
                  onChange={(e) => setAvoidWordsText(e.target.value)}
                  placeholder="Ajaib, Instan 1 malam, 100% pasti"
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 bg-[#FAF6F0] flex flex-wrap items-center justify-between gap-3">
            <div>
              {brands.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteBrand(activeBrand.id);
                    onNotify(`Profil "${activeBrand.brandName}" dihapus.`);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DF5B42] hover:underline whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Profil Ini</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-[#64748B] tabular-nums hidden sm:inline">
                Diperbarui: {new Date(activeBrand.updatedAt).toLocaleString('id-ID')}
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {justSaved ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Tersimpan</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Simpan Brand Brain</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
