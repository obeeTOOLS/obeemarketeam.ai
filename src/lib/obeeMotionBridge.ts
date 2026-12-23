import type { BrandBrain, ContentQueueItem } from '../shared/marketingTypes';

export const OBEEMOTION_URL_STORAGE_KEY = 'marketeam_obeemotion_url_v1';
const LEGACY_OBEEMOTION_URLS = new Set([
  'https://share.gemini.google/A75rs1iXBTOo',
  'https://share.gemini.google/A75rs1iXBTOo/',
  'https://share.gemini.google/tl7d5GFzpves',
  'https://share.gemini.google/tl7d5GFzpves/',
]);
export const DEFAULT_OBEEMOTION_URL = 'https://kinetikflow.vercel.app/';
export const OBEEMOTION_STUDIO_URL_STORAGE_KEY = 'marketeam_obeemotion_studio_url_v1';
export const DEFAULT_OBEEMOTION_STUDIO_URL = 'https://obeemotion.vercel.app/';
export const CUTFLOW_STUDIO_URL_STORAGE_KEY = 'marketeam_cutflow_studio_url_v1';
export const DEFAULT_CUTFLOW_STUDIO_URL = 'https://cutflow-drab.vercel.app/';
const MAX_URL_SCRIPT_CHARS = 2200;

export interface ObeeMotionExportItem {
  id: string;
  brand: string;
  title: string;
  script: string;
  tagline: string;
  channel: string;
  cta: string;
  contentType: string;
  status: string;
  scheduledFor?: string;
  scheduledTime?: string;
  brandColor?: string;
}

export interface ObeeMotionDeepLinkResult {
  url: string;
  isValidUrl: boolean;
  isGeminiCanvasPreview: boolean;
  scriptTruncatedInUrl: boolean;
  payload: ObeeMotionExportItem;
}

export function loadSavedObeeMotionUrl(): string {
  try {
    if (typeof window === 'undefined') return DEFAULT_OBEEMOTION_URL;
    const raw = window.localStorage.getItem(OBEEMOTION_URL_STORAGE_KEY);
    const trimmed = raw ? raw.trim() : '';
    if (!trimmed || LEGACY_OBEEMOTION_URLS.has(trimmed)) {
      if (trimmed) {
        window.localStorage.setItem(OBEEMOTION_URL_STORAGE_KEY, DEFAULT_OBEEMOTION_URL);
      }
      return DEFAULT_OBEEMOTION_URL;
    }
    return trimmed;
  } catch {
    return DEFAULT_OBEEMOTION_URL;
  }
}

export function saveObeeMotionUrl(rawUrl: string): string {
  const cleaned = normalizeObeeMotionUrl(rawUrl) || DEFAULT_OBEEMOTION_URL;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(OBEEMOTION_URL_STORAGE_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
  return cleaned;
}

export function loadSavedObeeMotionStudioUrl(): string {
  try {
    if (typeof window === 'undefined') return DEFAULT_OBEEMOTION_STUDIO_URL;
    const raw = window.localStorage.getItem(OBEEMOTION_STUDIO_URL_STORAGE_KEY);
    const trimmed = raw ? raw.trim() : '';
    return trimmed || DEFAULT_OBEEMOTION_STUDIO_URL;
  } catch {
    return DEFAULT_OBEEMOTION_STUDIO_URL;
  }
}

export function saveObeeMotionStudioUrl(rawUrl: string): string {
  const cleaned = normalizeObeeMotionUrl(rawUrl) || DEFAULT_OBEEMOTION_STUDIO_URL;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(OBEEMOTION_STUDIO_URL_STORAGE_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
  return cleaned;
}

export function loadSavedCutFlowStudioUrl(): string {
  try {
    if (typeof window === 'undefined') return DEFAULT_CUTFLOW_STUDIO_URL;
    const raw = window.localStorage.getItem(CUTFLOW_STUDIO_URL_STORAGE_KEY);
    const trimmed = raw ? raw.trim() : '';
    return trimmed || DEFAULT_CUTFLOW_STUDIO_URL;
  } catch {
    return DEFAULT_CUTFLOW_STUDIO_URL;
  }
}

export function saveCutFlowStudioUrl(rawUrl: string): string {
  const cleaned = normalizeObeeMotionUrl(rawUrl) || DEFAULT_CUTFLOW_STUDIO_URL;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CUTFLOW_STUDIO_URL_STORAGE_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
  return cleaned;
}

export function normalizeObeeMotionUrl(rawUrl: string): string | null {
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

export function isGeminiCanvasUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(normalizeObeeMotionUrl(rawUrl) || rawUrl);
    return (
      parsed.hostname === 'share.gemini.google' ||
      parsed.hostname.endsWith('.gemini.google') ||
      parsed.hostname === 'gemini.google.com'
    );
  } catch {
    return false;
  }
}

function findMatchingBrand(item: ContentQueueItem, brands: BrandBrain[]): BrandBrain | undefined {
  if (!Array.isArray(brands) || brands.length === 0) return undefined;
  const targetName = (item.brandName || '').trim().toLowerCase();
  if (!targetName) return undefined;
  return brands.find((b) => b.brandName.trim().toLowerCase() === targetName);
}

function extractCtaFromBody(body: string): string {
  const lines = body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (const line of lines) {
    const match = line.match(/^(?:\*{0,2})(?:cta|call\s+to\s+action|ajakan)(?:\*{0,2})\s*[:\-–]\s*(.+)$/i);
    if (match && match[1]) {
      return match[1].replace(/\*{1,2}/g, '').trim().slice(0, 180);
    }
  }
  const keywordMatch = body.match(/(?:komentar|ketik|dm)\s+[“"']?([A-Z0-9_-]{2,32})[”"']?/i);
  if (keywordMatch) {
    return keywordMatch[0].trim().slice(0, 120);
  }
  return '';
}

function resolveBrandTagline(brand: BrandBrain | undefined, item: ContentQueueItem): string {
  if (brand?.personalProfile?.signatureSignOff?.trim()) {
    return brand.personalProfile.signatureSignOff.trim().slice(0, 140);
  }
  if (brand?.personalProfile?.roleTitle?.trim()) {
    return brand.personalProfile.roleTitle.trim().slice(0, 140);
  }
  if (brand?.usp?.trim()) {
    const firstSentence = brand.usp.trim().split(/[.!?\n]/)[0]?.trim() || brand.usp.trim();
    return firstSentence.slice(0, 140);
  }
  if (item.metadataSummary?.trim()) {
    return item.metadataSummary.trim().slice(0, 140);
  }
  return '';
}

function isVeryLightHexColor(hex: string): boolean {
  const cleaned = hex.trim().replace(/^#/, '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => `${ch}${ch}`)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const relativeLuminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return relativeLuminance > 0.86;
}

function resolveBrandAccentColor(brand: BrandBrain | undefined): string | undefined {
  const vi = brand?.visualIdentity;
  if (!vi) return undefined;
  const candidates = [vi.accentColor, vi.primaryColor, vi.secondaryColor]
    .map((c) => (typeof c === 'string' ? c.trim() : ''))
    .filter((c) => /^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(c))
    .map((c) => (c.startsWith('#') ? c.toUpperCase() : `#${c.toUpperCase()}`));

  if (candidates.length === 0) return undefined;
  return candidates.find((hex) => !isVeryLightHexColor(hex)) || candidates[0];
}

export function toObeeMotionExportItem(
  item: ContentQueueItem,
  brands: BrandBrain[]
): ObeeMotionExportItem {
  const brand = findMatchingBrand(item, brands);
  const cleanBody = (item.body || '').trim();
  const cta = item.leadCtaKeyword?.trim()
    ? `Komentar "${item.leadCtaKeyword.trim()}"`
    : extractCtaFromBody(cleanBody);
  const brandColor = resolveBrandAccentColor(brand);

  return {
    id: item.id,
    brand: (item.brandName || brand?.brandName || 'Brand').trim(),
    title: (item.title || 'Tanpa Judul').trim(),
    script: cleanBody,
    tagline: resolveBrandTagline(brand, item),
    channel: (item.channel || 'Instagram').trim(),
    cta,
    contentType: (item.contentType || 'Reels').trim(),
    status: item.status,
    ...(item.scheduledFor ? { scheduledFor: item.scheduledFor } : {}),
    ...(item.scheduledTime ? { scheduledTime: item.scheduledTime } : {}),
    ...(brandColor ? { brandColor } : {}),
  };
}

export function buildObeeMotionExportItems(
  items: ContentQueueItem[],
  brands: BrandBrain[]
): ObeeMotionExportItem[] {
  return items.map((item) => toObeeMotionExportItem(item, brands));
}

export function buildObeeMotionDeepLink(
  rawBaseUrl: string,
  item: ContentQueueItem,
  brands: BrandBrain[]
): ObeeMotionDeepLinkResult {
  const payload = toObeeMotionExportItem(item, brands);
  const normalized = normalizeObeeMotionUrl(rawBaseUrl) || DEFAULT_OBEEMOTION_URL;
  const isCanvas = isGeminiCanvasUrl(normalized);

  try {
    const targetUrl = new URL(normalized);
    const scriptForUrl =
      payload.script.length > MAX_URL_SCRIPT_CHARS
        ? `${payload.script.slice(0, MAX_URL_SCRIPT_CHARS).trim()}...`
        : payload.script;
    const scriptTruncatedInUrl = payload.script.length > MAX_URL_SCRIPT_CHARS;

    targetUrl.searchParams.set('source', 'marketeam');
    targetUrl.searchParams.set('brand', payload.brand);
    targetUrl.searchParams.set('title', payload.title);
    if (scriptForUrl) targetUrl.searchParams.set('script', scriptForUrl);
    if (payload.tagline) targetUrl.searchParams.set('tagline', payload.tagline);
    if (payload.cta) targetUrl.searchParams.set('cta', payload.cta);
    if (payload.channel) targetUrl.searchParams.set('channel', payload.channel);
    if (payload.contentType) targetUrl.searchParams.set('contentType', payload.contentType);
    if (payload.brandColor) targetUrl.searchParams.set('brandColor', payload.brandColor);

    return {
      url: targetUrl.toString(),
      isValidUrl: true,
      isGeminiCanvasPreview: isCanvas,
      scriptTruncatedInUrl,
      payload,
    };
  } catch {
    return {
      url: DEFAULT_OBEEMOTION_URL,
      isValidUrl: false,
      isGeminiCanvasPreview: true,
      scriptTruncatedInUrl: false,
      payload,
    };
  }
}

export function buildObeeMotionClipboardFallback(payload: ObeeMotionExportItem): string {
  return [
    `Brand: ${payload.brand}`,
    `Judul: ${payload.title}`,
    payload.tagline ? `Tagline: ${payload.tagline}` : '',
    payload.cta ? `CTA: ${payload.cta}` : '',
    `Channel: ${payload.channel}`,
    '',
    'Naskah / Script:',
    payload.script,
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n');
}
