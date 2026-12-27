import {
  getWibTodayYmd,
  type AgentKey,
  type BrandBrain,
  type ContentQueueItem,
  type ShowcaseProject,
} from '../shared/marketingTypes';

export const BUSINESS_MACHINE_URL_STORAGE_KEY = 'marketeam_business_machine_url_v1';
export const DEFAULT_BUSINESS_MACHINE_URL = 'https://businessmachine.vercel.app/';

export function getDefaultBusinessMachineUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: Record<string, string | undefined> }).env
          ?.VITE_OBEE_BUSINESS_MACHINE_URL
      : undefined;
  return (envUrl && normalizeBusinessMachineUrl(envUrl)) || DEFAULT_BUSINESS_MACHINE_URL;
}

export interface BusinessMachineProductOffer {
  title: string;
  format?: string;
  niche?: string;
  audience?: string;
  usp?: string;
  promoPrice?: string;
  normalPrice?: string;
  checkoutUrl?: string;
  summary?: string;
}

export interface BusinessMachineImportItemPreview {
  tempId: string;
  title: string;
  channel: string;
  contentType: string;
  agentSource: AgentKey;
  body: string;
  cta?: string;
  metadataSummary: string;
}

export interface BusinessMachineParseResult {
  ok: boolean;
  error?: string;
  sourceLabel: string;
  suggestedBrandName?: string;
  product?: BusinessMachineProductOffer;
  items: BusinessMachineImportItemPreview[];
}

export interface BusinessMachineDeepLinkResult {
  url: string;
  isValidUrl: boolean;
  brandName: string;
}

export function normalizeBusinessMachineUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function loadSavedBusinessMachineUrl(): string {
  const fallback = getDefaultBusinessMachineUrl();
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(BUSINESS_MACHINE_URL_STORAGE_KEY);
    const trimmed = raw ? raw.trim() : '';
    if (!trimmed) return fallback;
    return normalizeBusinessMachineUrl(trimmed) || fallback;
  } catch {
    return fallback;
  }
}

export function saveBusinessMachineUrl(rawUrl: string): string {
  const cleaned = normalizeBusinessMachineUrl(rawUrl) || DEFAULT_BUSINESS_MACHINE_URL;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(BUSINESS_MACHINE_URL_STORAGE_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
  return cleaned;
}

function truncateText(raw: string | undefined, maxChars: number): string {
  const cleaned = (raw || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars - 1).trim()}…`;
}

export function buildBusinessMachineDeepLink(
  rawBaseUrl: string,
  brand: BrandBrain
): BusinessMachineDeepLinkResult {
  const normalized = normalizeBusinessMachineUrl(rawBaseUrl) || DEFAULT_BUSINESS_MACHINE_URL;
  const brandName = (brand.brandName || 'Brand').trim();

  try {
    const targetUrl = new URL(normalized);
    const audienceSummary = [
      brand.targetAudience?.demographics?.trim(),
      brand.targetAudience?.psychographics?.trim(),
    ]
      .filter(Boolean)
      .join(' | ');
    const painPointsSummary = (brand.targetAudience?.corePainPoints || [])
      .map((p) => p.trim())
      .filter(Boolean)
      .slice(0, 4)
      .join('; ');

    targetUrl.searchParams.set('source', 'marketeam');
    targetUrl.searchParams.set('brand', truncateText(brandName, 120));
    if (brand.industryNiche?.trim()) {
      targetUrl.searchParams.set('niche', truncateText(brand.industryNiche, 180));
    }
    if (audienceSummary) {
      targetUrl.searchParams.set('audience', truncateText(audienceSummary, 280));
    }
    if (brand.usp?.trim()) {
      targetUrl.searchParams.set('usp', truncateText(brand.usp, 260));
    }
    if (painPointsSummary) {
      targetUrl.searchParams.set('painPoints', truncateText(painPointsSummary, 280));
    }
    if (brand.productDetails?.trim()) {
      targetUrl.searchParams.set('product', truncateText(brand.productDetails, 240));
    }
    if (brand.toneOfVoice?.style?.trim()) {
      targetUrl.searchParams.set('tone', truncateText(brand.toneOfVoice.style, 140));
    }
    targetUrl.searchParams.set('language', brand.defaultLanguage || 'id');

    return {
      url: targetUrl.toString(),
      isValidUrl: true,
      brandName,
    };
  } catch {
    return {
      url: getDefaultBusinessMachineUrl(),
      isValidUrl: false,
      brandName,
    };
  }
}

export interface MicroToolDeepLinkContent {
  channel?: string;
  title?: string;
  hook?: string;
  body?: string;
  cta?: string;
}

const MICRO_TOOL_MAX_URL_LENGTH = 1980;
const MICRO_TOOL_MAX_BODY_CHARS = 1000;

function extractHookFromQueueItem(item: ContentQueueItem): string {
  const singleHeadline = item.visualDraft?.single?.headline?.trim();
  if (singleHeadline && singleHeadline.length >= 6) {
    return singleHeadline;
  }
  const firstSlideHeadline = item.visualDraft?.carousel?.slides?.[0]?.headline?.trim();
  if (firstSlideHeadline && firstSlideHeadline.length >= 6) {
    return firstSlideHeadline;
  }
  const body = (item.body || '').trim();
  if (body) {
    const hookLabelMatch = body.match(/(?:^|\n)\s*(?:\*{0,2})?(?:hook(?:\s+3\s*detik)?|pembuka)(?:\*{0,2})?\s*[:\-–]\s*(.+)/i);
    if (hookLabelMatch?.[1]?.trim()) {
      return hookLabelMatch[1].replace(/\*{1,2}/g, '').replace(/^[“"']|[”"']$/g, '').trim();
    }
    const firstMeaningfulLine = body
      .split(/\r?\n/)
      .map((line) => line.replace(/^\[[^\]]+\]\s*/, '').replace(/^#+\s*/, '').replace(/\*{1,2}/g, '').trim())
      .find((line) => line.length >= 12 && !/^(?:visual|shot|musik|audio|durasi|catatan|---)/i.test(line));
    if (firstMeaningfulLine) {
      return firstMeaningfulLine;
    }
  }
  return (item.title || '').trim();
}

function extractCtaFromQueueItem(item: ContentQueueItem): string {
  const body = (item.body || '').trim();
  if (body) {
    const ctaLineMatch = body.match(
      /(?:^|\n)\s*(?:\*{0,2})?(?:cta|call\s+to\s+action|ajakan)(?:\*{0,2})?\s*[:\-–]\s*(.+)/i
    );
    if (ctaLineMatch?.[1]?.trim()) {
      return ctaLineMatch[1].replace(/\*{1,2}/g, '').trim();
    }
    const commentCtaMatch = body.match(
      /(?:komen(?:tar)?|ketik|tulis|dm)\s+[“"']?[A-Z0-9_-]{2,24}[”"']?[^\n.!?]{0,120}/i
    );
    if (commentCtaMatch?.[0]?.trim()) {
      return commentCtaMatch[0].replace(/\*{1,2}/g, '').trim();
    }
  }
  const kw = item.leadCtaKeyword?.trim();
  if (kw) {
    return `Komen "${kw}" untuk mendapatkan aksesnya via DM`;
  }
  const singleCta = item.visualDraft?.single?.ctaText?.trim();
  if (singleCta) return singleCta;
  const lastSlide = item.visualDraft?.carousel?.slides?.[item.visualDraft.carousel.slides.length - 1];
  if (lastSlide?.body?.trim()) return lastSlide.body.trim();
  return '';
}

function formatContentChannelLabel(item: ContentQueueItem): string {
  const ch = (item.channel || '').trim();
  const ct = (item.contentType || '').trim();
  const combined = `${ch} ${ct}`.toLowerCase();
  if (combined.includes('meta ads') || combined.includes('fb ads') || combined.includes('ig ads')) {
    return 'Meta Ads';
  }
  if (combined.includes('google ads') || combined.includes('search ads')) {
    return 'Google Ads';
  }
  if (combined.includes('reels')) return 'Instagram Reels';
  if (combined.includes('story')) return 'IG Story';
  if (combined.includes('carousel')) return 'Instagram Carousel';
  if (combined.includes('tiktok')) return 'TikTok';
  if (combined.includes('threads')) return 'Threads';
  if (combined.includes('youtube')) return 'YouTube';
  if (combined.includes('email')) return 'Email';
  if (combined.includes('blog') || combined.includes('seo') || combined.includes('artikel')) {
    return 'Blog SEO';
  }
  return ch || ct || 'Instagram Feed';
}

export function buildMicroToolContentFromQueueItem(item: ContentQueueItem): MicroToolDeepLinkContent {
  const rawBody = (item.body || '').trim();
  const slidePoints = (item.visualDraft?.carousel?.slides || [])
    .map((s, idx) => `${idx + 1}. ${s.headline || ''}${s.body ? ` — ${s.body}` : ''}`.trim())
    .filter(Boolean)
    .join(' | ');
  const combinedBody = rawBody.length >= 60 ? rawBody : [rawBody, slidePoints].filter(Boolean).join('\n');

  return {
    channel: formatContentChannelLabel(item),
    title: item.title,
    hook: extractHookFromQueueItem(item),
    body: combinedBody,
    cta: extractCtaFromQueueItem(item),
  };
}

export function resolveBrandForQueueItem(
  item: ContentQueueItem,
  brands: BrandBrain[],
  fallbackBrand?: BrandBrain
): BrandBrain | undefined {
  const target = (item.brandName || '').trim().toLowerCase();
  if (target) {
    const exact = brands.find((b) => b.brandName.trim().toLowerCase() === target);
    if (exact) return exact;
  }
  return fallbackBrand ?? brands[0];
}

/**
 * Builds a 1-click non-destructive deep-link directly to obee Business Machine
 * Modul 01 -> Tab "Tool & Canvas" (`source=marketeam&tab=tool`), pre-filling Brand Brain
 * and content context while keeping total encoded URL length safely below 2,000 characters.
 */
export function buildBusinessMachineMicroToolDeepLink(
  brand: BrandBrain | undefined,
  content: MicroToolDeepLinkContent,
  rawBaseUrl?: string
): BusinessMachineDeepLinkResult {
  const resolvedBase =
    (rawBaseUrl && normalizeBusinessMachineUrl(rawBaseUrl)) || loadSavedBusinessMachineUrl();
  const brandName = (brand?.brandName || '').trim();

  try {
    const targetUrl = new URL(resolvedBase);
    const params = new URLSearchParams();

    const setIfNonEmpty = (key: string, value: string | undefined, maxChars: number) => {
      const clean = truncateText(value, maxChars);
      if (clean) {
        params.set(key, clean);
      }
    };

    params.set('source', 'marketeam');
    params.set('tab', 'tool');

    if (brand) {
      const audienceSummary = [
        brand.targetAudience?.demographics?.trim(),
        brand.targetAudience?.psychographics?.trim(),
      ]
        .filter(Boolean)
        .join(' | ');
      const painPointsSummary = (brand.targetAudience?.corePainPoints || [])
        .map((p) => p.trim())
        .filter(Boolean)
        .slice(0, 5)
        .join('; ');

      setIfNonEmpty('brand', brandName, 120);
      setIfNonEmpty('niche', brand.industryNiche, 180);
      setIfNonEmpty('audience', audienceSummary, 300);
      setIfNonEmpty('painPoints', painPointsSummary, 400);
      setIfNonEmpty('usp', brand.usp, 250);
      setIfNonEmpty('tone', brand.toneOfVoice?.style, 140);
      setIfNonEmpty('language', brand.defaultLanguage || 'id', 10);
    }

    setIfNonEmpty('contentChannel', content.channel, 80);
    setIfNonEmpty('contentTitle', content.title, 180);
    setIfNonEmpty('contentHook', content.hook, 300);
    setIfNonEmpty('contentCta', content.cta, 240);

    const rawBodyClean = truncateText(content.body, MICRO_TOOL_MAX_BODY_CHARS);
    if (rawBodyClean) {
      params.set('contentBody', rawBodyClean);
    }

    const buildFinalUrl = () => {
      targetUrl.search = params.toString();
      return targetUrl.toString();
    };

    // Enforce strict < 2,000 char browser-safe total URL length by trimming contentBody first,
    // then optional long brand fields only if still over budget.
    let finalUrl = buildFinalUrl();
    if (finalUrl.length > MICRO_TOOL_MAX_URL_LENGTH && rawBodyClean) {
      let bodyLimit = Math.min(rawBodyClean.length, 760);
      while (finalUrl.length > MICRO_TOOL_MAX_URL_LENGTH && bodyLimit >= 120) {
        params.set('contentBody', truncateText(rawBodyClean, bodyLimit));
        finalUrl = buildFinalUrl();
        bodyLimit -= 90;
      }
      if (finalUrl.length > MICRO_TOOL_MAX_URL_LENGTH) {
        params.delete('contentBody');
        finalUrl = buildFinalUrl();
      }
    }

    if (finalUrl.length > MICRO_TOOL_MAX_URL_LENGTH) {
      const shrinkOrder: Array<[string, number]> = [
        ['painPoints', 180],
        ['audience', 160],
        ['usp', 140],
        ['contentHook', 160],
        ['contentCta', 140],
      ];
      for (const [key, limit] of shrinkOrder) {
        if (finalUrl.length <= MICRO_TOOL_MAX_URL_LENGTH) break;
        const val = params.get(key);
        if (val && val.length > limit) {
          params.set(key, truncateText(val, limit));
          finalUrl = buildFinalUrl();
        }
      }
    }

    return {
      url: finalUrl,
      isValidUrl: true,
      brandName: brandName || 'Brand',
    };
  } catch {
    return {
      url: getDefaultBusinessMachineUrl(),
      isValidUrl: false,
      brandName: brandName || 'Brand',
    };
  }
}

export function buildBusinessMachineBrandClipboard(brand: BrandBrain): string {
  const audience = [
    brand.targetAudience?.demographics?.trim(),
    brand.targetAudience?.psychographics?.trim(),
  ]
    .filter(Boolean)
    .join(' — ');
  const painPoints = (brand.targetAudience?.corePainPoints || [])
    .map((p) => p.trim())
    .filter(Boolean);

  return [
    `Brand: ${brand.brandName}`,
    brand.industryNiche ? `Niche / Industri: ${brand.industryNiche}` : '',
    audience ? `Target Audiens: ${audience}` : '',
    brand.usp ? `USP: ${brand.usp}` : '',
    painPoints.length > 0 ? `Pain Points Utama:\n- ${painPoints.join('\n- ')}` : '',
    brand.productDetails ? `Konteks Produk Saat Ini:\n${brand.productDetails}` : '',
    brand.toneOfVoice?.style ? `Gaya Bahasa: ${brand.toneOfVoice.style}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function pickString(obj: Record<string, unknown> | null, keys: string[]): string {
  if (!obj) return '';
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val);
    }
  }
  return '';
}

function sanitizeOptionalHttpUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return normalizeBusinessMachineUrl(trimmed) ?? undefined;
}

function normalizeChannel(rawChannel: string, fallbackKind: 'ads' | 'organic'): string {
  const low = rawChannel.trim().toLowerCase();
  if (!low) return fallbackKind === 'ads' ? 'Meta Ads' : 'Instagram';
  if (low.includes('meta') || low.includes('fb ads') || low.includes('ig ads') || low === 'ads') {
    return 'Meta Ads';
  }
  if (low.includes('instagram') || low === 'ig' || low.includes('reels') || low.includes('story')) {
    return 'Instagram';
  }
  if (low.includes('tiktok')) return 'TikTok';
  if (low.includes('threads')) return 'Threads';
  if (low.includes('facebook') || low === 'fb') return 'Facebook';
  if (low.includes('linkedin')) return 'LinkedIn';
  if (low.includes('youtube') || low === 'yt') return 'YouTube';
  if (low.includes('whatsapp') || low === 'wa') return 'WhatsApp';
  return rawChannel.trim().slice(0, 48);
}

function inferContentType(
  rawType: string,
  channel: string,
  fallbackKind: 'ads' | 'organic'
): string {
  const cleaned = rawType.trim();
  if (cleaned) return cleaned.slice(0, 64);
  if (channel === 'Meta Ads' || fallbackKind === 'ads') return 'Meta Ads Copy';
  if (channel === 'Instagram') return 'Instagram Post';
  return 'Social Post';
}

function formatSlidesArray(rawSlides: unknown): string {
  if (!Array.isArray(rawSlides) || rawSlides.length === 0) return '';
  const lines: string[] = [];
  rawSlides.forEach((slide, idx) => {
    if (typeof slide === 'string' && slide.trim()) {
      const cleanSlide = slide.trim();
      lines.push(/^slide\s+\d+\s*[:\-–]/i.test(cleanSlide) ? cleanSlide : `Slide ${idx + 1}: ${cleanSlide}`);
      return;
    }
    const rec = asRecord(slide);
    if (!rec) return;
    const heading = pickString(rec, ['headline', 'title', 'heading', 'hook']);
    const text = pickString(rec, ['body', 'text', 'content', 'copy', 'description', 'points']);
    const combined = [heading, text].filter(Boolean).join(' — ');
    if (combined) {
      lines.push(`Slide ${idx + 1}: ${combined}`);
    }
  });
  return lines.join('\n');
}

function formatHashtags(rawTags: unknown): string {
  if (typeof rawTags === 'string' && rawTags.trim()) return rawTags.trim();
  if (Array.isArray(rawTags)) {
    return rawTags
      .map((t) => (typeof t === 'string' ? t.trim() : ''))
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t.replace(/^#+/, '')}`))
      .join(' ');
  }
  return '';
}

function parseRawContentItem(
  raw: unknown,
  idx: number,
  fallbackKind: 'ads' | 'organic',
  product?: BusinessMachineProductOffer
): BusinessMachineImportItemPreview | null {
  const rec = asRecord(raw);
  if (!rec) return null;

  const rawChannel = pickString(rec, ['channel', 'platform', 'kanal']);
  const channel = normalizeChannel(rawChannel, fallbackKind);
  const isAds =
    fallbackKind === 'ads' ||
    channel.toLowerCase().includes('ads') ||
    pickString(rec, ['contentType', 'type', 'format']).toLowerCase().includes('ads');

  const contentType = inferContentType(
    pickString(rec, ['contentType', 'type', 'format', 'postType', 'contentFormat']),
    channel,
    isAds ? 'ads' : 'organic'
  );

  const angle = pickString(rec, ['angle', 'awarenessLevel', 'stage', 'pillar', 'category', 'objective']);
  const hook = pickString(rec, ['hook', 'openingHook', 'opening']);
  const headline = pickString(rec, ['headline', 'adHeadline', 'coverTitle']);
  const primaryBody = pickString(rec, [
    'body',
    'caption',
    'primaryText',
    'script',
    'copy',
    'adCopy',
    'content',
    'text',
  ]);
  const description = pickString(rec, ['description', 'linkDescription', 'subheadline']);
  const slidesBlock = formatSlidesArray(rec.slides ?? rec.carouselSlides);
  const visualIdea = pickString(rec, ['visualIdea', 'visualDirection', 'visualPrompt', 'creativeBrief']);
  const cta = pickString(rec, ['cta', 'callToAction', 'ctaText']);
  const hashtags = formatHashtags(rec.hashtags ?? rec.tags);
  const checkoutUrl =
    sanitizeOptionalHttpUrl(pickString(rec, ['checkoutUrl', 'checkoutLink', 'url', 'link'])) ??
    product?.checkoutUrl;

  const title =
    pickString(rec, ['title', 'name', 'judul', 'headline']) ||
    (angle
      ? `${isAds ? 'Meta Ads' : contentType} · ${angle}`
      : `${product?.title ? `${product.title} — ` : ''}${contentType} #${idx + 1}`);

  const bodyParts: string[] = [];
  if (hook && (!primaryBody || !primaryBody.toLowerCase().includes(hook.toLowerCase().slice(0, 24)))) {
    bodyParts.push(`HOOK:\n${hook}`);
  }
  if (headline && headline !== title) {
    bodyParts.push(`HEADLINE:\n${headline}`);
  }
  if (primaryBody) {
    bodyParts.push(primaryBody);
  }
  if (slidesBlock) {
    bodyParts.push(`STRUKTUR SLIDE:\n${slidesBlock}`);
  }
  if (description) {
    bodyParts.push(`DESKRIPSI:\n${description}`);
  }
  if (visualIdea) {
    bodyParts.push(`ARAHAN VISUAL / CREATIVE:\n${visualIdea}`);
  }
  if (cta) {
    bodyParts.push(`CTA: ${cta}`);
  }
  if (checkoutUrl && !primaryBody.includes(checkoutUrl)) {
    bodyParts.push(`Link Penawaran: ${checkoutUrl}`);
  }
  if (hashtags) {
    bodyParts.push(hashtags);
  }

  const finalBody = bodyParts.join('\n\n').trim();
  if (!finalBody) return null;

  const metaPieces = [
    'Impor obee Business Machine',
    angle ? `Angle: ${angle}` : '',
    product?.promoPrice ? `Promo: ${product.promoPrice}` : '',
  ].filter(Boolean);

  return {
    tempId: `bm-preview-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    title: title.slice(0, 140),
    channel,
    contentType,
    agentSource: isAds ? 'ads' : 'copywriter',
    body: finalBody,
    ...(cta ? { cta: cta.slice(0, 160) } : {}),
    metadataSummary: metaPieces.join(' · ').slice(0, 220),
  };
}

function parseProductOffer(root: Record<string, unknown>): BusinessMachineProductOffer | undefined {
  const prodRec =
    asRecord(root.product) ??
    asRecord(root.offer) ??
    asRecord(root.digitalProduct) ??
    asRecord(root.landingPage);

  const title =
    pickString(prodRec, ['title', 'name', 'productName', 'productTitle']) ||
    pickString(root, ['productTitle', 'productName', 'offerTitle']);
  const format = pickString(prodRec, ['format', 'productType', 'type', 'category']);
  const niche = pickString(prodRec, ['niche', 'industry', 'market']) || pickString(root, ['niche']);
  const audience =
    pickString(prodRec, ['audience', 'targetAudience', 'targetMarket']) ||
    pickString(root, ['audience', 'targetAudience']);
  const usp = pickString(prodRec, ['usp', 'uniqueSellingPoint', 'valueProposition', 'promise']);
  const promoPrice =
    pickString(prodRec, ['promoPrice', 'salePrice', 'price', 'hargaPromo']) ||
    pickString(root, ['promoPrice']);
  const normalPrice =
    pickString(prodRec, ['normalPrice', 'regularPrice', 'originalPrice', 'hargaNormal']) ||
    pickString(root, ['normalPrice']);
  const checkoutUrl = sanitizeOptionalHttpUrl(
    pickString(prodRec, ['checkoutUrl', 'checkoutLink', 'paymentUrl', 'orderUrl', 'link']) ||
      pickString(root, ['checkoutUrl', 'checkoutLink'])
  );
  const summary = pickString(prodRec, ['summary', 'description', 'positioning', 'tagline']);

  if (!title && !checkoutUrl && !promoPrice && !summary) {
    return undefined;
  }

  return {
    title: title || 'Produk Digital (obee Business Machine)',
    ...(format ? { format } : {}),
    ...(niche ? { niche } : {}),
    ...(audience ? { audience } : {}),
    ...(usp ? { usp } : {}),
    ...(promoPrice ? { promoPrice } : {}),
    ...(normalPrice ? { normalPrice } : {}),
    ...(checkoutUrl ? { checkoutUrl } : {}),
    ...(summary ? { summary } : {}),
  };
}

export function parseBusinessMachinePackage(rawJsonText: string): BusinessMachineParseResult {
  const trimmed = rawJsonText.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Tempel data JSON atau unggah file .json dari obee Business Machine terlebih dahulu.',
      sourceLabel: 'obee Business Machine',
      items: [],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error: 'Format JSON tidak valid. Pastikan file atau teks yang ditempel adalah JSON utuh.',
      sourceLabel: 'obee Business Machine',
      items: [],
    };
  }

  // Case 1: Raw array of content items
  if (Array.isArray(parsed)) {
    const items = parsed
      .map((entry, idx) => parseRawContentItem(entry, idx, 'organic'))
      .filter((item): item is BusinessMachineImportItemPreview => item !== null);
    if (items.length === 0) {
      return {
        ok: false,
        error: 'Array JSON tidak berisi konten dengan naskah/body yang bisa diimpor.',
        sourceLabel: 'obee Business Machine',
        items: [],
      };
    }
    return {
      ok: true,
      sourceLabel: 'obee Business Machine (Array JSON)',
      items,
    };
  }

  const root = asRecord(parsed);
  if (!root) {
    return {
      ok: false,
      error: 'Struktur JSON tidak dikenali. Gunakan objek paket atau array konten.',
      sourceLabel: 'obee Business Machine',
      items: [],
    };
  }

  const sourceLabel = pickString(root, ['source', 'app']) || 'obee Business Machine';
  const suggestedBrandName = pickString(root, ['brandName', 'brand', 'businessName']) || undefined;
  const product = parseProductOffer(root);

  const items: BusinessMachineImportItemPreview[] = [];

  const pushArray = (candidate: unknown, fallbackKind: 'ads' | 'organic') => {
    if (!Array.isArray(candidate)) return;
    for (const entry of candidate) {
      const parsedItem = parseRawContentItem(entry, items.length, fallbackKind, product);
      if (parsedItem) items.push(parsedItem);
    }
  };

  pushArray(root.items, 'organic');
  pushArray(root.queue, 'organic');
  pushArray(root.contents, 'organic');
  pushArray(root.metaAds, 'ads');
  pushArray(root.ads, 'ads');
  pushArray(root.adCopies, 'ads');
  pushArray(root.instagramContents, 'organic');
  pushArray(root.instagramPosts, 'organic');
  pushArray(root.organicContents, 'organic');

  if (items.length === 0 && !product) {
    return {
      ok: false,
      error:
        'Tidak ditemukan daftar konten (items / metaAds / instagramContents) maupun info produk pada JSON ini.',
      sourceLabel,
      suggestedBrandName,
      items: [],
    };
  }

  return {
    ok: true,
    sourceLabel,
    suggestedBrandName,
    product,
    items,
  };
}

function extractCompactLeadKeyword(cta: string | undefined): string | undefined {
  if (!cta) return undefined;
  const match = cta.match(/(?:ketik|komentar|komen|dm)\s+[“"']?([A-Z0-9_-]{2,24})[”"']?/i);
  if (match && match[1]) {
    return match[1].toUpperCase();
  }
  return undefined;
}

export function buildQueueItemsFromBusinessMachine(
  previews: BusinessMachineImportItemPreview[],
  targetBrandName: string
): ContentQueueItem[] {
  const nowIso = new Date().toISOString();
  const todayWib = getWibTodayYmd();
  const batchStamp = Date.now().toString(36);

  return previews.map((preview, idx) => {
    const leadKeyword = extractCompactLeadKeyword(preview.cta);
    return {
      id: `bm-${batchStamp}-${idx + 1}-${Math.random().toString(36).slice(2, 6)}`,
      brandName: targetBrandName.trim(),
      title: preview.title,
      agentSource: preview.agentSource,
      channel: preview.channel,
      contentType: preview.contentType,
      body: preview.body,
      metadataSummary: preview.metadataSummary,
      status: 'Draft',
      scheduledFor: todayWib,
      autoPublishEnabled: false,
      revisionCount: 0,
      updatedAt: nowIso,
      ...(leadKeyword ? { leadCtaKeyword: leadKeyword } : {}),
    };
  });
}

export interface AppendProductResult {
  updatedBrand: BrandBrain;
  addedToProductDetails: boolean;
  addedToShowcase: boolean;
}

export function appendBusinessMachineProductToBrand(
  brand: BrandBrain,
  product: BusinessMachineProductOffer
): AppendProductResult {
  const cleanTitle = product.title.trim();
  const existingDetails = (brand.productDetails || '').trim();
  const alreadyInDetails =
    cleanTitle.length >= 4 &&
    existingDetails.toLowerCase().includes(cleanTitle.toLowerCase());

  let nextProductDetails = existingDetails;
  let addedToProductDetails = false;

  if (!alreadyInDetails) {
    const pricePart = [
      product.promoPrice ? `Promo ${product.promoPrice}` : '',
      product.normalPrice ? `Normal ${product.normalPrice}` : '',
    ]
      .filter(Boolean)
      .join(' / ');

    const lines = [
      `[Produk Digital · obee Business Machine]`,
      `- Produk: ${cleanTitle}${product.format ? ` (${product.format})` : ''}`,
      pricePart ? `- Harga: ${pricePart}` : '',
      product.usp ? `- USP / Nilai Utama: ${product.usp}` : '',
      product.summary ? `- Ringkasan: ${product.summary}` : '',
      product.checkoutUrl ? `- Link Checkout: ${product.checkoutUrl}` : '',
    ].filter(Boolean);

    nextProductDetails = existingDetails
      ? `${existingDetails}\n\n${lines.join('\n')}`
      : lines.join('\n');
    addedToProductDetails = true;
  }

  const existingShowcase = Array.isArray(brand.showcaseProjects)
    ? brand.showcaseProjects
    : [];
  const alreadyInShowcase = existingShowcase.some(
    (proj) => proj.projectName.trim().toLowerCase() === cleanTitle.toLowerCase()
  );

  let nextShowcase: ShowcaseProject[] = existingShowcase;
  let addedToShowcase = false;

  if (!alreadyInShowcase && cleanTitle) {
    const contextParts = [
      product.format,
      product.promoPrice ? `Promo ${product.promoPrice}` : '',
      product.checkoutUrl,
    ].filter(Boolean);

    const newProject: ShowcaseProject = {
      id: `proj-bm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      projectName: cleanTitle.slice(0, 120),
      clientOrContext:
        contextParts.join(' · ').slice(0, 180) || 'Produk Digital (obee Business Machine)',
      visualHook:
        (product.usp || product.summary || 'Penawaran produk digital dari obee Business Machine').slice(
          0,
          220
        ),
    };
    nextShowcase = [...existingShowcase, newProject];
    addedToShowcase = true;
  }

  return {
    updatedBrand: {
      ...brand,
      productDetails: nextProductDetails,
      showcaseProjects: nextShowcase,
      updatedAt: new Date().toISOString(),
    },
    addedToProductDetails,
    addedToShowcase,
  };
}

export const BUSINESS_MACHINE_SAMPLE_JSON = JSON.stringify(
  {
    source: 'obee-business-machine',
    version: '1.0',
    brandName: 'Nama Brand',
    product: {
      title: 'Playbook Konten UMKM 30 Hari',
      format: 'E-Book + Template Canva',
      promoPrice: 'Rp 99.000',
      normalPrice: 'Rp 249.000',
      checkoutUrl: 'https://lynk.id/brand/playbook-30-hari',
      usp: 'Langsung pakai 30 skrip & template feed tanpa mulai dari nol',
    },
    items: [
      {
        title: 'Meta Ads · Pain Point Kehabisan Ide Konten',
        channel: 'Meta Ads',
        contentType: 'Meta Ads Copy',
        angle: 'Problem-Aware',
        hook: 'Masih bingung tiap pagi mau posting apa untuk jualan?',
        body: 'Kebanyakan pemilik bisnis berhenti posting bukan karena malas, tapi karena mulai dari layar kosong setiap hari...',
        headline: '30 Template Konten Siap Pakai · Promo Rp 99.000',
        cta: 'Klik tombol di bawah untuk akses instan hari ini.',
      },
      {
        title: 'IG Carousel · 5 Kesalahan Konten Promosi',
        channel: 'Instagram',
        contentType: 'Instagram Carousel',
        angle: 'Edukasi & Soft-Selling',
        hook: 'Jualan tiap hari tapi sepi interaksi? Cek 5 pola ini.',
        body: 'Slide 1: Cover hook\nSlide 2-5: Breakdown solusi praktis\nSlide 6: Penawaran Playbook 30 Hari',
        cta: 'Komentar "PLAYBOOK" untuk link promo.',
      },
    ],
  },
  null,
  2
);
