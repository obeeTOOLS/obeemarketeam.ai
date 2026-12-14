import {
  AlertTriangle,
  Camera,
  Check,
  Clock,
  Copy,
  Globe,
  Loader2,
  MessageSquareText,
  PlusCircle,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { requestFacebookEditorialSummary } from '../lib/apiClient';
import type {
  BrandBrain,
  ContentQueueItem,
  FacebookEditorialSummaryOutput,
  OutputLanguage,
} from '../shared/marketingTypes';

interface FacebookEditorialPanelProps {
  activeBrand: BrandBrain;
  articleTitle: string;
  articleMarkdown: string;
  seedKeyword?: string;
  urlSlug?: string;
  language: OutputLanguage;
  summary: FacebookEditorialSummaryOutput | null;
  onSummaryChange: (next: FacebookEditorialSummaryOutput | null) => void;
  onAddQueueItems: (items: ContentQueueItem[]) => void;
  onNotify: (message: string) => void;
  onClose?: () => void;
}

const IGNORED_SOCIAL_DOMAINS = [
  'instagram.com',
  'facebook.com',
  'fb.com',
  'youtube.com',
  'youtu.be',
  'tiktok.com',
  'linkedin.com',
  'twitter.com',
  'x.com',
  'drive.google.com',
  'docs.google.com',
  'wa.me',
  'whatsapp.com',
  't.me',
  'bit.ly',
  'linktr.ee',
  'canva.com',
  'make.com',
];

function inferDefaultArticleUrl(brand: BrandBrain, urlSlug?: string): string {
  const haystack = [
    brand.industryNiche,
    brand.productDetails,
    brand.usp,
    brand.toneOfVoice?.style,
  ]
    .filter(Boolean)
    .join(' ');

  const domainRegex =
    /(?:https?:\/\/)?(?:www\.)?([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|id|co\.id|org|net|io|media|news|web\.id|my\.id|or\.id|ac\.id|go\.id))/gi;

  let matchedDomain = '';
  let match: RegExpExecArray | null = domainRegex.exec(haystack);
  while (match) {
    const candidate = (match[1] || '').toLowerCase();
    const isIgnored = IGNORED_SOCIAL_DOMAINS.some(
      (ignored) => candidate === ignored || candidate.endsWith(`.${ignored}`)
    );
    if (candidate && !isIgnored) {
      matchedDomain = candidate;
      break;
    }
    match = domainRegex.exec(haystack);
  }

  if (!matchedDomain) return '';
  const cleanSlug = (urlSlug || '')
    .trim()
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
  return cleanSlug ? `https://${matchedDomain}/${cleanSlug}` : `https://${matchedDomain}`;
}

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function buildDefaultScheduledSlot(suggestedBestTime?: string): string {
  const target = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const timeMatch = (suggestedBestTime || '').match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
  const hour = timeMatch ? Number.parseInt(timeMatch[1], 10) : 19;
  const minute = timeMatch ? Number.parseInt(timeMatch[2], 10) : 30;
  target.setHours(hour, minute, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(
    target.getHours()
  )}:${pad(target.getMinutes())}`;
}

export function FacebookEditorialPanel({
  activeBrand,
  articleTitle,
  articleMarkdown,
  seedKeyword,
  urlSlug,
  language,
  summary,
  onSummaryChange,
  onAddQueueItems,
  onNotify,
  onClose,
}: FacebookEditorialPanelProps) {
  const inferredUrl = useMemo(
    () => inferDefaultArticleUrl(activeBrand, urlSlug),
    [activeBrand, urlSlug]
  );

  const [articleUrl, setArticleUrl] = useState(inferredUrl);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'caption' | 'comment' | null>(null);
  const [savedQueueId, setSavedQueueId] = useState<string | null>(null);

  useEffect(() => {
    setArticleUrl((prev) => (prev.trim() ? prev : inferredUrl));
  }, [inferredUrl]);

  const captionWordCount = useMemo(
    () => (summary ? countWords(summary.postCaption) : 0),
    [summary]
  );

  const captionHasExternalLink = useMemo(
    () => (summary ? /https?:\/\/|www\./i.test(summary.postCaption) : false),
    [summary]
  );

  async function handleGenerate() {
    if (!articleMarkdown.trim() || articleMarkdown.trim().length < 80) {
      setError('Naskah artikel terlalu pendek untuk diringkas ke Facebook Page.');
      return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      const res = await requestFacebookEditorialSummary({
        brand: activeBrand,
        articleTitle: articleTitle.trim() || seedKeyword || 'Artikel Editorial',
        articleMarkdown: articleMarkdown.trim(),
        seedKeyword: seedKeyword?.trim() || undefined,
        articleUrl: articleUrl.trim() || undefined,
        urlSlug: urlSlug?.trim() || undefined,
        language,
      });
      onSummaryChange(res.data);
      setSavedQueueId(null);
      onNotify('Ringkasan Editorial Facebook Page (tanpa link di caption) berhasil disusun.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyusun ringkasan editorial Facebook Page.'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleCopy(key: 'caption' | 'comment', text: string, label: string) {
    if (!text.trim()) return;
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    onNotify(`${label} berhasil disalin.`);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  }

  function handleSaveToQueue() {
    if (!summary) return;
    const nowIso = new Date().toISOString();
    const cleanTitle = (summary.headlineHook || articleTitle || seedKeyword || 'Artikel Editorial')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 96);

    const photoSection =
      summary.photoDirections.length > 0
        ? summary.photoDirections.map((item, idx) => `${idx + 1}. ${item}`).join('\n')
        : 'Gunakan 1–3 foto asli lapangan dengan rasio 4:5 atau 1:1 tanpa watermark.';

    const bodySections = [
      summary.postCaption.trim(),
      '---',
      `KOMENTAR PERTAMA (TEMPEL LINK ARTIKEL DI SINI):\n${summary.firstCommentText.trim()}`,
      summary.discussionPrompt?.trim()
        ? `PEMANTIK DISKUSI:\n${summary.discussionPrompt.trim()}`
        : '',
      `REKOMENDASI FOTO ASLI:\n${photoSection}`,
      summary.suggestedBestTime?.trim()
        ? `JAM TAYANG DISARANKAN: ${summary.suggestedBestTime.trim()}`
        : '',
      summary.editorialNotes?.trim() ? `CATATAN REDAKSI: ${summary.editorialNotes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const itemId =
      savedQueueId || `q_fb_ed_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const queueItem: ContentQueueItem = {
      id: itemId,
      brandName: activeBrand.brandName,
      title: `[FB Editorial] ${cleanTitle}`,
      agentSource: 'seo',
      channel: 'Facebook Page',
      contentType: 'Editorial Micro-Post + Foto',
      body: bodySections,
      metadataSummary: `FB Editorial · ${captionWordCount} kata · Link di Komentar 1`,
      status: 'Draft',
      scheduledFor: buildDefaultScheduledSlot(summary.suggestedBestTime),
      revisionCount: 0,
      updatedAt: nowIso,
    };

    onAddQueueItems([queueItem]);
    setSavedQueueId(itemId);
    onNotify(
      savedQueueId
        ? 'Pembaruan Ringkasan Editorial Facebook disimpan di Content Queue.'
        : 'Ringkasan Editorial Facebook Page ditambahkan ke Content Queue.'
    );
  }

  return (
    <div className="rounded-xl border border-[#C7D7EA] bg-gradient-to-b from-[#F5F9FF] to-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#162A47] text-white">
              <MessageSquareText className="w-4 h-4 text-[#F59E3F]" />
            </span>
            <h3 className="text-sm font-bold text-[#162A47]">
              Ringkasan Editorial Facebook Page (Ramah Algoritma)
            </h3>
          </div>
          <p className="text-xs text-[#475569] leading-relaxed max-w-2xl">
            Menyuling artikel SEO menjadi narasi editorial 120–210 kata yang nyaman dibaca langsung
            di beranda Facebook <strong className="text-[#162A47]">tanpa link di badan caption</strong>,
            dilengkapi draf <strong className="text-[#162A47]">Komentar Pertama</strong> untuk menaruh
            tautan artikel lengkap dan arahan foto asli.
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel Ringkasan Facebook"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#64748B] hover:text-[#162A47] hover:bg-[#EAF1F8] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-3 p-3.5 rounded-xl bg-white border border-[#DCE6F2]">
        <div className="flex-1 min-w-0">
          <label
            htmlFor="fb-editorial-article-url"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#162A47] mb-1.5"
          >
            <Globe className="w-3.5 h-3.5 text-[#1A7A62]" />
            <span>URL Artikel Website (otomatis dimasukkan ke Komentar Pertama)</span>
          </label>
          <input
            id="fb-editorial-article-url"
            type="url"
            value={articleUrl}
            onChange={(e) => setArticleUrl(e.target.value)}
            placeholder="https://buktiindonesia.com/judul-artikel"
            className="w-full h-9 px-3 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162A47]/20 focus:border-[#162A47]"
          />
        </div>

        <button
          type="button"
          disabled={isGenerating}
          onClick={handleGenerate}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] disabled:opacity-60 rounded-lg whitespace-nowrap transition-colors"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F59E3F]" />
              <span>Menyusun Ringkasan...</span>
            </>
          ) : summary ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 text-[#F59E3F]" />
              <span>Buat Ulang (1 Kredit)</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-[#F59E3F]" />
              <span>Buat Ringkasan Facebook (1 Kredit)</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left column: Main Facebook Caption */}
            <div className="flex flex-col rounded-xl border border-[#E6DFD5] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#162A47]">
                    Caption Facebook Page
                  </h4>
                  <p className="text-[11px] text-[#64748B]">
                    Tanpa tautan luar di badan teks agar jangkauan organik tetap tinggi
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FAF6F0] border border-[#E6DFD5] text-[11px] font-mono tabular-nums font-semibold text-[#162A47]">
                    {captionWordCount} kata
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('caption', summary.postCaption, 'Caption Facebook Page')
                    }
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg whitespace-nowrap"
                  >
                    {copiedKey === 'caption' ? (
                      <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'caption' ? 'Disalin' : 'Salin Caption FB'}</span>
                  </button>
                </div>
              </div>

              {captionHasExternalLink && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Terdeteksi tautan di badan caption. Pindahkan URL ke Komentar Pertama agar tidak
                    menurunkan jangkauan organik Facebook.
                  </span>
                </div>
              )}

              <textarea
                rows={13}
                value={summary.postCaption}
                onChange={(e) =>
                  onSummaryChange({
                    ...summary,
                    postCaption: e.target.value,
                  })
                }
                aria-label="Caption Facebook Page"
                className="w-full flex-1 p-3.5 text-sm leading-relaxed text-[#162A47] bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162A47]/20 focus:border-[#162A47] resize-y"
              />
            </div>

            {/* Right column: First Comment + Photo Directions + Timing */}
            <div className="flex flex-col gap-3.5">
              <div className="rounded-xl border border-[#E6DFD5] bg-white p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#162A47]">
                      Komentar Pertama (Tautan Artikel)
                    </h4>
                    <p className="text-[11px] text-[#64748B]">
                      Tempel di kolom komentar tepat setelah postingan utama tayang
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('comment', summary.firstCommentText, 'Komentar Pertama')
                    }
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-lg whitespace-nowrap"
                  >
                    {copiedKey === 'comment' ? (
                      <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedKey === 'comment' ? 'Disalin' : 'Salin Komentar Pertama'}
                    </span>
                  </button>
                </div>

                <textarea
                  rows={4}
                  value={summary.firstCommentText}
                  onChange={(e) =>
                    onSummaryChange({
                      ...summary,
                      firstCommentText: e.target.value,
                    })
                  }
                  aria-label="Komentar Pertama Facebook"
                  className="w-full p-3 text-xs leading-relaxed text-[#162A47] bg-[#FAF6F0]/60 border border-[#E6DFD5] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#162A47]/20 focus:border-[#162A47] resize-y"
                />
              </div>

              <div className="rounded-xl border border-[#E6DFD5] bg-white p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#162A47]">
                  <Camera className="w-3.5 h-3.5 text-[#E87D1E]" />
                  <span>Rekomendasi Foto Asli (1–3 Foto)</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#334155] leading-relaxed">
                  {summary.photoDirections.map((direction, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-[#FAF6F0] border border-[#E6DFD5] text-[10px] font-mono tabular-nums font-bold text-[#162A47] shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{direction}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2.5 border-t border-[#F1ECE4] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      <Clock className="w-3.5 h-3.5 text-[#1A7A62]" />
                      <span>Jam Tayang Disarankan</span>
                    </div>
                    <p className="font-mono text-xs font-semibold text-[#162A47]">
                      {summary.suggestedBestTime}
                    </p>
                  </div>

                  {summary.discussionPrompt?.trim() && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        Pemantik Diskusi
                      </div>
                      <p className="text-xs text-[#334155] leading-relaxed">
                        {summary.discussionPrompt}
                      </p>
                    </div>
                  )}
                </div>

                {summary.editorialNotes?.trim() && (
                  <div className="p-2.5 rounded-lg bg-[#FAF6F0]/80 border border-[#E6DFD5] text-[11px] text-[#475569] leading-relaxed">
                    <span className="font-semibold text-[#162A47]">Catatan Redaksi: </span>
                    {summary.editorialNotes}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DCE6F2]">
            <p className="text-[11px] text-[#64748B]">
              Simpan ke Content Queue agar masuk antrean jadwal Facebook Page bersama naskah &
              komentar pertamanya.
            </p>
            <button
              type="button"
              onClick={handleSaveToQueue}
              className={`inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white rounded-lg whitespace-nowrap transition-colors ${
                savedQueueId
                  ? 'bg-[#0F766E] hover:bg-[#115E59]'
                  : 'bg-[#1A7A62] hover:bg-[#14634F]'
              }`}
            >
              {savedQueueId ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <PlusCircle className="w-3.5 h-3.5" />
              )}
              <span>
                {savedQueueId
                  ? 'Simpan Pembaruan di Queue'
                  : 'Simpan ke Content Queue (Facebook Page)'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
