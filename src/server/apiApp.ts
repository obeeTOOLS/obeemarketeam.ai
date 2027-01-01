import { issueSignedToken, put } from '@vercel/blob';
import {
  handleUpload,
  handleUploadPresigned,
  type HandleUploadBody,
  type HandleUploadPresignedBody,
} from '@vercel/blob/client';
import { createHash, randomUUID, timingSafeEqual } from 'crypto';
import { lookup as dnsLookup } from 'dns/promises';
import express, { type Express, type Request, type Response } from 'express';
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'fs/promises';
import { isIP } from 'net';
import path from 'path';
import {
  AGENT_METADATA,
  AGENT_MODELS,
  RAW_SYSTEM_PROMPTS,
} from './agentPrompts.ts';
import { AGENT_RESPONSE_SCHEMAS } from './agentSchemas.ts';
import {
  createSlidingWindowRateLimiter,
  extractBearerToken,
  requireFirebaseAuth,
  verifyFirebaseIdToken,
  type AuthenticatedApiRequest,
} from './firebaseAuthGuard.ts';
import {
  requireActiveSubscriptionAndCredits,
  type VerifiedSubscriptionRequest,
} from './subscriptionGuard.ts';
import {
  runSupervisorQc,
  sanitizeSupervisorRequest,
} from './supervisorQc.ts';
import {
  getInsightEvaluatorProvidersStatus,
  runOrganicInsightEvaluator,
} from './insightEvaluator.ts';
import { canAccessSaasFeature, isSuperAdminEmail } from '../shared/saasTypes.ts';
import { generateMarketeamSaasPitchDeckPdfBuffer } from '../shared/marketeamSaasPitchDeckPdf.ts';
import {
  GeminiApiError,
  runAdsFromAnalysis,
  runAgentRevision,
  runAlgorithmRadar,
  runArticleToReelsConverter,
  runAudienceVoiceResearch,
  runBRollDirector,
  runBrandBrainUrlIngest,
  runBrandConsistencyAudit,
  runBrandDocumentIngest,
  runCampaignAnalyst,
  runCarouselCopyOptimizer,
  runCarouselQcReview,
  runCarouselSubtitleGenerator,
  runCharacterDnaExtract,
  runCompetitorGapResearch,
  runContentCalendarGenerator,
  runContentCopywriter,
  runContentRepurposer,
  runDeepBrandMarketResearch,
  runDrivePhotoRecommender,
  runFacebookEditorialSummary,
  runGuardrailAudit,
  runInstagramCaptionPolisher,
  runManualArticleSeoOptimizer,
  runMarketResearcher,
  runNewsToContentAgent,
  runOrchestratorBrief,
  runOrganicContentAnalysis,
  runOrganicRehooksFromAnalysis,
  runPerformanceAds,
  runPhotoPromptDirector,
  runPhotoToVideoPromptDirector,
  runPosterVisualAudit,
  runQuickDailyStoryGenerator,
  runReelsLeadCopyOptimizer,
  runSeoWriter,
  runSlidePhotoAutoMatcher,
  runTextToAudioVoiceover,
  runThreadsStoryGenerator,
  runVisualIdentityExtractFromImages,
  runVisualIdentityRecommendations,
  runYoutubeToContentAgent,
} from './geminiAgents.ts';
import {
  ALGORITHM_RADAR_PLATFORMS,
  BRAND_BRAIN_PRESETS,
  getWibTodayYmd,
  parseCanonicalYoutubeUrl,
  resolveVideoPublishTargets,
  sanitizeCampaignChannelMix,
  type AbTestRecommendation,
  type AdObjective,
  type AgentKey,
  type AlgorithmRadarPlatform,
  type ArticleToReelsDuration,
  type ArticleToReelsMode,
  type BRollAspectRatio,
  type BRollInputMode,
  type BRollVisualStyle,
  type BrandBrain,
  type BrandCharacterAsset,
  type BrandConsistencyContentSample,
  type BrandKnowledgeDocCategory,
  type CampaignAnalysisOutput,
  type CampaignMetricsInput,
  type CarouselQcReviewSlideInput,
  type ContentEvidenceAngle,
  type DrivePhotoCandidate,
  type ImageAspectRatio,
  type InsightEvaluationScope,
  type InsightEvaluatorProvider,
  type NewsToContentFormat,
  type NewsToContentPerspective,
  type OrganicMetricsInput,
  type OrganicPostMetricRow,
  type OrganicSpreadsheetSummary,
  type OutputLanguage,
  type YoutubeToContentFormat,
  type YoutubeToContentPerspective,
  type YoutubeToContentSplitMode,
  type PerformanceMemorySnippet,
  type PhotoPromptMode,
  type PhotoToVideoAspectRatio,
  type PhotoToVideoStyle,
  type PosterVisualAuditSegment,
  type QuickStoryTheme,
  type ThreadsStoryPerspective,
  type ThreadsStoryStyle,
  type RepurposeTargetChannel,
  type SlidePhotoAutoMatchSlideInput,
  type VideoPublishTarget,
  type VoiceoverDialogueTurn,
  type VoiceoverMode,
  type VoiceoverStylePreset,
  type VoiceoverVoiceName,
} from '../shared/marketingTypes.ts';

const VALID_AGENTS: AgentKey[] = [
  'orchestrator',
  'researcher',
  'copywriter',
  'ads',
  'seo',
  'analyst',
];

const ALLOWED_WEBHOOK_AUTH_HEADERS = new Set([
  'Authorization',
  'X-API-Key',
  'X-Webhook-Secret',
]);

const MEDIA_DIR = path.resolve('/tmp/marketeam-media');
const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB decoded image cap
const MAX_STORED_MEDIA_FILES = 80;
const MEDIA_FILENAME_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/i;
const VALID_ASPECT_RATIOS = new Set(['1:1', '4:5', '9:16', '16:9']);
const ALLOWED_VIDEO_CONTENT_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];
const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB cap for Reels & TikTok videos
const VIDEO_BLOB_PATHNAME_RE = /^marketeam-video\/[a-zA-Z0-9._-]{4,140}\.(mp4|mov|webm)$/i;

function isValidBrand(brand: unknown): brand is BrandBrain {
  if (!brand || typeof brand !== 'object') return false;
  const b = brand as Record<string, unknown>;
  return typeof b.brandName === 'string' && b.brandName.trim().length > 0;
}

function normalizeLanguage(lang: unknown): OutputLanguage {
  return lang === 'en' ? 'en' : 'id';
}

function normalizeObjective(obj: unknown): AdObjective {
  if (obj === 'Traffic' || obj === 'Leads' || obj === 'Sales') return obj;
  return 'Sales';
}

function sendAgentError(res: Response, err: unknown, fallbackMessage: string): void {
  if (err instanceof GeminiApiError) {
    if (err.retryable && err.retryAfterSec) {
      res.setHeader('Retry-After', String(err.retryAfterSec));
    }
    res.status(err.statusCode).json({
      error: err.message,
      retryable: err.retryable,
      ...(err.retryAfterSec ? { retryAfterSec: err.retryAfterSec } : {}),
    });
    return;
  }
  const message = err instanceof Error ? err.message : fallbackMessage;
  const lower = message.toLowerCase();
  const isRateLimit = message.includes('429') || lower.includes('resource_exhausted');
  const isTransient =
    isRateLimit ||
    message.includes('503') ||
    message.includes('502') ||
    message.includes('504') ||
    lower.includes('timeout') ||
    lower.includes('overloaded') ||
    lower.includes('high demand') ||
    lower.includes('unavailable');
  const retryAfterSec = isRateLimit ? 12 : isTransient ? 5 : undefined;
  if (retryAfterSec) {
    res.setHeader('Retry-After', String(retryAfterSec));
  }
  res.status(isRateLimit ? 429 : isTransient ? 503 : 500).json({
    error: message,
    retryable: isTransient,
    ...(retryAfterSec ? { retryAfterSec } : {}),
  });
}

function sanitizePublicUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      !host.includes('.')
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function sanitizeMarketRegion(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().slice(0, 80);
  return cleaned || undefined;
}

function sanitizeReferenceUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const results: string[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (results.length >= 3) break;
    const cleaned = sanitizePublicUrl(entry);
    if (!cleaned || cleaned.length > 500) continue;
    try {
      const parsed = new URL(cleaned);
      if (isIP(parsed.hostname) && isPrivateOrReservedIp(parsed.hostname)) continue;
      if (!seen.has(cleaned)) {
        seen.add(cleaned);
        results.push(cleaned);
      }
    } catch {
      // ignore invalid
    }
  }
  return results;
}

function sanitizePerformanceMemory(raw: unknown): PerformanceMemorySnippet[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const cleaned: PerformanceMemorySnippet[] = [];
  for (const item of raw.slice(0, 3)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 140) : '';
    const metricsSummary =
      typeof obj.metricsSummary === 'string' ? obj.metricsSummary.trim().slice(0, 260) : '';
    if (!title && !metricsSummary) continue;
    const topBottlenecks = Array.isArray(obj.topBottlenecks)
      ? obj.topBottlenecks
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .slice(0, 3)
          .map((x) => x.trim().slice(0, 220))
      : [];
    const topActions = Array.isArray(obj.topActions)
      ? obj.topActions
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .slice(0, 3)
          .map((x) => x.trim().slice(0, 220))
      : [];
    cleaned.push({
      title: title || 'Laporan Audit Performa',
      mode: obj.mode === 'organic' ? 'organic' : 'paid',
      channel: typeof obj.channel === 'string' ? obj.channel.trim().slice(0, 80) : 'Multi-Channel',
      periodLabel: typeof obj.periodLabel === 'string' ? obj.periodLabel.trim().slice(0, 60) : '',
      metricsSummary,
      overallHealth:
        typeof obj.overallHealth === 'string' ? obj.overallHealth.trim().slice(0, 100) : '',
      topBottlenecks,
      topActions,
    });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();
  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(normalized.slice(7));
  }
  const version = isIP(normalized);
  if (version === 4) {
    const parts = normalized.split('.').map((n) => Number.parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (version === 6) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function validateOutboundWebhookUrl(
  raw: unknown
): Promise<{ url: string; host: string } | { error: string }> {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { error: 'Masukkan URL Webhook HTTPS yang valid (contoh: https://hook.eu2.make.com/...).' };
  }
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { error: 'Format URL Webhook tidak valid.' };
  }
  if (parsed.protocol !== 'https:') {
    return { error: 'Webhook Auto-Publish hanya mengizinkan protokol HTTPS yang aman.' };
  }
  if (parsed.username || parsed.password) {
    return { error: 'URL Webhook tidak boleh menyertakan kredensial user:password di dalam URL.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    !host.includes('.')
  ) {
    return { error: 'Host internal/lokal tidak diizinkan untuk Webhook.' };
  }
  if (isIP(host) && isPrivateOrReservedIp(host)) {
    return { error: 'Alamat IP privat atau internal tidak diizinkan untuk Webhook.' };
  }

  try {
    const records = await dnsLookup(host, { all: true });
    if (!records.length || records.some((rec) => isPrivateOrReservedIp(rec.address))) {
      return { error: 'Domain Webhook mengarah ke alamat jaringan privat/internal yang diblokir.' };
    }
  } catch {
    return { error: `Domain Webhook "${host}" tidak dapat ditemukan melalui DNS.` };
  }

  return { url: parsed.toString(), host };
}

function detectImageFormatFromMagicBytes(
  buf: Buffer
): { ext: 'png' | 'jpg' | 'webp'; mimeType: string } | null {
  if (buf.length < 12) return null;
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mimeType: 'image/png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mimeType: 'image/jpeg' };
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mimeType: 'image/webp' };
  }
  return null;
}

function getPublicBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  const forwardedHost = req.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || req.get('host');
  if (host) {
    const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const proto = forwardedProto || req.protocol || 'https';
    return `${proto}://${host}`;
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`;
  }
  return `http://localhost:${Number(process.env.PORT) || 3000}`;
}

function sanitizeWebhookImageUrl(raw: unknown, baseUrl: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/api/media/')) {
    const filename = trimmed.slice('/api/media/'.length);
    return MEDIA_FILENAME_RE.test(filename) ? `${baseUrl}/api/media/${filename}` : '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function sanitizeWebhookVideoUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      !host.includes('.')
    ) {
      return '';
    }
    if (isIP(host) && isPrivateOrReservedIp(host)) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function extractVercelBlobEnv(req: Request): {
  blobStoreId: string;
  blobReadWriteToken: string;
  webhookPublicKey: string;
  vercelOidcToken: string;
} {
  const blobStoreId = process.env.BLOB_STORE_ID?.trim() || '';
  const blobReadWriteToken = process.env.BLOB_READ_WRITE_TOKEN?.trim() || '';
  const webhookPublicKey = process.env.BLOB_WEBHOOK_PUBLIC_KEY?.trim() || '';
  const rawOidcHeader = req.headers['x-vercel-oidc-token'];
  const vercelOidcToken =
    (typeof rawOidcHeader === 'string'
      ? rawOidcHeader
      : Array.isArray(rawOidcHeader)
        ? rawOidcHeader[0]
        : ''
    )?.trim() ||
    process.env.VERCEL_OIDC_TOKEN?.trim() ||
    '';
  return { blobStoreId, blobReadWriteToken, webhookPublicKey, vercelOidcToken };
}

function isSameOriginBrowserRequest(req: Request): boolean {
  const origin = req.get('origin');
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = req.get('x-forwarded-host')?.split(',')[0]?.trim().toLowerCase();
    const reqHost = (forwardedHost || req.get('host') || '').toLowerCase();
    return Boolean(reqHost) && originHost === reqHost;
  } catch {
    return false;
  }
}

async function pruneOldMediaFiles(): Promise<void> {
  try {
    const names = await readdir(MEDIA_DIR);
    if (names.length <= MAX_STORED_MEDIA_FILES) return;
    const stats = await Promise.all(
      names
        .filter((name) => MEDIA_FILENAME_RE.test(name))
        .map(async (name) => {
          const fullPath = path.resolve(MEDIA_DIR, name);
          const info = await stat(fullPath).catch(() => null);
          return info ? { fullPath, mtimeMs: info.mtimeMs } : null;
        })
    );
    const sorted = stats
      .filter((item): item is { fullPath: string; mtimeMs: number } => Boolean(item))
      .sort((a, b) => a.mtimeMs - b.mtimeMs);
    const excess = sorted.length - MAX_STORED_MEDIA_FILES;
    for (let i = 0; i < excess; i += 1) {
      await unlink(sorted[i].fullPath).catch(() => undefined);
    }
  } catch {
    // non-fatal cleanup error
  }
}

interface TelegramAlertConfig {
  configured: boolean;
  botToken: string;
  chatId: string;
}

function resolveTelegramConfig(): TelegramAlertConfig {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim() || '';
  const validToken = /^[0-9]{6,14}:[A-Za-z0-9_-]{20,80}$/.test(botToken);
  const validChatId = /^-?[0-9]{4,20}$/.test(chatId) || /^@[a-zA-Z0-9_]{4,64}$/.test(chatId);
  return {
    configured: validToken && validChatId,
    botToken: validToken ? botToken : '',
    chatId: validChatId ? chatId : '',
  };
}

async function sendServerTelegramAlert(
  message: string
): Promise<{ sent: boolean; error?: string; statusCode?: number }> {
  const cfg = resolveTelegramConfig();
  if (!cfg.configured) {
    return { sent: false, error: 'Telegram Bot belum dikonfigurasi di server.' };
  }
  const cleanText = String(message || '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, 3800);
  if (!cleanText) {
    return { sent: false, error: 'Pesan Telegram kosong.' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6_000);
  try {
    const resp = await fetch(`https://api.telegram.org/bot${cfg.botToken}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: cfg.chatId,
        text: cleanText,
        disable_web_page_preview: true,
      }),
      redirect: 'error',
      signal: controller.signal,
    });
    if (!resp.ok) {
      const preview = (await resp.text().catch(() => '')).trim().slice(0, 180);
      return {
        sent: false,
        statusCode: resp.status,
        error: `Telegram API merespons ${resp.status}${preview ? `: ${preview}` : ''}`,
      };
    }
    return { sent: true, statusCode: resp.status };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      sent: false,
      error: isAbort
        ? 'Koneksi ke Telegram API melewati batas waktu (6 detik).'
        : 'Gagal menghubungi server Telegram API.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

function resolveHermesBridgeKey(): string {
  const raw = process.env.HERMES_AGENT_API_KEY?.trim() || '';
  return raw.length >= 24 ? raw : '';
}

function verifyHermesAgentApiKey(providedKey: string, expectedKey: string): boolean {
  if (!providedKey || !expectedKey || expectedKey.length < 24) return false;
  const a = createHash('sha256').update(providedKey, 'utf8').digest();
  const b = createHash('sha256').update(expectedKey, 'utf8').digest();
  return timingSafeEqual(a, b);
}

function requireHermesAgentKey(req: Request, res: Response, next: () => void): void {
  const expectedKey = resolveHermesBridgeKey();
  if (!expectedKey) {
    res.status(503).json({
      error:
        'Hermes Agent Bridge belum aktif di server. Atur environment variable HERMES_AGENT_API_KEY (minimal 24 karakter) terlebih dahulu.',
      code: 'HERMES_BRIDGE_NOT_CONFIGURED',
    });
    return;
  }

  const rawAuth = typeof req.headers.authorization === 'string' ? req.headers.authorization.trim() : '';
  const bearerMatch = /^bearer\s+(.+)$/i.exec(rawAuth);
  const rawHeaderKey = req.headers['x-agent-api-key'];
  const headerKey =
    typeof rawHeaderKey === 'string'
      ? rawHeaderKey.trim()
      : Array.isArray(rawHeaderKey)
        ? (rawHeaderKey[0] || '').trim()
        : '';
  const providedKey = bearerMatch ? bearerMatch[1].trim() : headerKey;

  if (!verifyHermesAgentApiKey(providedKey, expectedKey)) {
    res.status(401).json({
      error: 'Kunci autentikasi Hermes Agent Bridge tidak valid atau tidak ditemukan.',
      code: 'HERMES_UNAUTHORIZED',
    });
    return;
  }

  next();
}

const DEFAULT_SUPERVISOR_ALLOWED_ORIGINS = [
  'https://businessmachine.vercel.app',
];

function resolveSupervisorApiSecret(): string {
  const raw = process.env.SUPERVISOR_API_SECRET?.trim() || '';
  return raw.length >= 24 ? raw : '';
}

function verifySupervisorApiSecret(providedSecret: string, expectedSecret: string): boolean {
  if (!providedSecret || !expectedSecret || expectedSecret.length < 24) return false;
  const a = createHash('sha256').update(providedSecret, 'utf8').digest();
  const b = createHash('sha256').update(expectedSecret, 'utf8').digest();
  return timingSafeEqual(a, b);
}

function resolveSupervisorAllowedOrigins(): Set<string> {
  const envRaw = process.env.SUPERVISOR_ALLOWED_ORIGINS?.trim() || '';
  const candidates = [
    ...DEFAULT_SUPERVISOR_ALLOWED_ORIGINS,
    ...envRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  ];

  const allowed = new Set<string>();
  for (const entry of candidates) {
    if (entry === '*') continue; // Never allow wildcard CORS on authenticated supervisor endpoints
    try {
      const parsed = new URL(entry);
      const isHttps = parsed.protocol === 'https:';
      const isLocalDev =
        parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
      if (isHttps || isLocalDev) {
        allowed.add(parsed.origin);
      }
    } catch {
      // Ignore malformed origin entries
    }
  }
  return allowed;
}

function supervisorCorsMiddleware(req: Request, res: Response, next: () => void): void {
  const rawOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (rawOrigin) {
    const allowedOrigins = resolveSupervisorAllowedOrigins();
    const isAllowed = allowedOrigins.has(rawOrigin);

    if (isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', rawOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Supervisor-Secret'
      );
      res.setHeader('Access-Control-Max-Age', '600');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    } else {
      res.status(403).json({
        ok: false,
        error: 'Origin tidak diizinkan untuk mengakses MARKETEAM Supervisor API.',
        code: 'SUPERVISOR_CORS_FORBIDDEN',
      });
      return;
    }
  } else if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
}

function requireSupervisorApiSecret(req: Request, res: Response, next: () => void): void {
  const expectedSecret = resolveSupervisorApiSecret();
  if (!expectedSecret) {
    res.status(503).json({
      ok: false,
      error:
        'MARKETEAM Supervisor API belum aktif di server. Atur environment variable SUPERVISOR_API_SECRET (minimal 24 karakter) terlebih dahulu.',
      code: 'SUPERVISOR_NOT_CONFIGURED',
    });
    return;
  }

  const rawAuth =
    typeof req.headers.authorization === 'string' ? req.headers.authorization.trim() : '';
  const bearerMatch = /^bearer\s+(.+)$/i.exec(rawAuth);
  const rawHeaderSecret = req.headers['x-supervisor-secret'];
  const headerSecret =
    typeof rawHeaderSecret === 'string'
      ? rawHeaderSecret.trim()
      : Array.isArray(rawHeaderSecret)
        ? (rawHeaderSecret[0] || '').trim()
        : '';
  const providedSecret = bearerMatch ? bearerMatch[1].trim() : headerSecret;

  if (!verifySupervisorApiSecret(providedSecret, expectedSecret)) {
    res.status(401).json({
      ok: false,
      error: 'Kunci autentikasi MARKETEAM Supervisor tidak valid atau tidak ditemukan.',
      code: 'SUPERVISOR_UNAUTHORIZED',
    });
    return;
  }

  next();
}

export function createApiApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use((_req: Request, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '14mb' }));

  const aiRateLimiter = createSlidingWindowRateLimiter({
    windowMs: 60_000,
    maxRequests: 35,
    keyPrefix: 'ai',
    message: 'Batas permintaan AI per menit tercapai.',
  });
  const mediaRateLimiter = createSlidingWindowRateLimiter({
    windowMs: 60_000,
    maxRequests: 60,
    keyPrefix: 'media',
    message: 'Batas unggahan media per menit tercapai.',
  });
  const webhookRateLimiter = createSlidingWindowRateLimiter({
    windowMs: 60_000,
    maxRequests: 25,
    keyPrefix: 'webhook',
    message: 'Batas pengiriman webhook per menit tercapai.',
  });
  const agentBridgeRateLimiter = createSlidingWindowRateLimiter({
    windowMs: 60_000,
    maxRequests: 20,
    keyPrefix: 'agent-bridge',
    message: 'Batas permintaan Hermes Agent Bridge per menit tercapai.',
  });
  const supervisorRateLimiter = createSlidingWindowRateLimiter({
    windowMs: 60_000,
    maxRequests: 25,
    keyPrefix: 'supervisor-qc',
    message: 'Batas permintaan MARKETEAM Supervisor QC per menit tercapai.',
  });

  // Protect all AI orchestration, agent generation, and outbound webhook routes with verified Firebase Auth, SaaS quota/entitlement guard & rate limits
  app.use(
    '/api/orchestrator',
    requireFirebaseAuth,
    aiRateLimiter,
    requireActiveSubscriptionAndCredits
  );
  app.use(
    '/api/agents',
    requireFirebaseAuth,
    aiRateLimiter,
    requireActiveSubscriptionAndCredits
  );
  app.use(
    '/api/webhook/publish',
    requireFirebaseAuth,
    webhookRateLimiter,
    requireActiveSubscriptionAndCredits
  );
  app.use(
    '/api/webhook/schedule-mode',
    requireFirebaseAuth,
    webhookRateLimiter
  );
  app.use(
    '/api/webhook/schedule',
    requireFirebaseAuth,
    webhookRateLimiter,
    requireActiveSubscriptionAndCredits
  );
  app.use(
    '/api/webhook/schedule-cancel',
    requireFirebaseAuth,
    webhookRateLimiter,
    requireActiveSubscriptionAndCredits
  );
  app.use(
    '/api/webhook/schedule-status',
    requireFirebaseAuth,
    webhookRateLimiter
  );
  app.use(
    '/api/webhook/recover-scheduled',
    requireFirebaseAuth,
    webhookRateLimiter
  );
  app.use(
    '/api/agency',
    requireFirebaseAuth,
    webhookRateLimiter
  );
  app.use(
    '/api/agent-bridge',
    agentBridgeRateLimiter,
    requireHermesAgentKey
  );
  app.use(
    '/api/supervisor',
    supervisorCorsMiddleware,
    supervisorRateLimiter,
    requireSupervisorApiSecret
  );

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasBlob = Boolean(
      process.env.BLOB_STORE_ID?.trim() || process.env.BLOB_READ_WRITE_TOKEN?.trim()
    );
    res.json({
      ok: true,
      timestamp: new Date().toISOString(),
      imageStorage: hasBlob ? 'vercel-blob' : 'ephemeral-tmp',
    });
  });

  // Public direct-download endpoint for the official 14-slide MARKETEAM SaaS Commercial Pitch Deck (.PDF: 11 main + 3 appendix)
  // Designed for ManyChat DM buttons, Instagram Bio, and WhatsApp sharing.
  const handleDownloadPitchDeck = (req: Request, res: Response) => {
    try {
      const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
        .split(',')[0]
        .trim();
      const forwardedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
        .split(',')[0]
        .trim();
      const isLocalOrPreview =
        !forwardedHost ||
        forwardedHost.startsWith('localhost') ||
        forwardedHost.startsWith('127.0.0.1') ||
        forwardedHost.includes('.run.app');
      const resolvedAppUrl =
        process.env.MARKETEAM_PUBLIC_URL?.trim() ||
        (!isLocalOrPreview
          ? `${forwardedProto || 'https'}://${forwardedHost}`
          : 'https://obeemarketeamai.vercel.app');

      const { buffer, filename } = generateMarketeamSaasPitchDeckPdfBuffer({
        appUrl: resolvedAppUrl,
        whatsappOverride: process.env.MARKETEAM_PITCH_WHATSAPP?.trim() || undefined,
      });

      const isInline = String(req.query.view || '').trim() === '1';
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `${isInline ? 'inline' : 'attachment'}; filename="${filename}"`
      );
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.status(200).send(buffer);
    } catch (err) {
      console.error('Failed to generate Pitch Deck PDF:', err);
      res.status(500).json({ error: 'Gagal menyiapkan file Pitch Deck PDF.' });
    }
  };
  app.get('/api/download-pitch-deck', handleDownloadPitchDeck);
  app.get('/api/pitch-deck', handleDownloadPitchDeck);

  app.post(
    '/api/media/upload',
    requireFirebaseAuth,
    mediaRateLimiter,
    requireActiveSubscriptionAndCredits,
    async (req: AuthenticatedApiRequest, res: Response) => {
    try {
      const { dataUrl, aspectRatio } = req.body ?? {};
      if (typeof dataUrl !== 'string') {
        res.status(400).json({ error: 'Data gambar base64 wajib dikirim.' });
        return;
      }

      const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
        dataUrl.trim()
      );
      if (!match) {
        res.status(400).json({
          error: 'Format gambar tidak didukung. Gunakan PNG, JPEG, atau WebP.',
        });
        return;
      }

      const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
      if (buffer.length === 0 || buffer.length > MAX_MEDIA_BYTES) {
        res.status(400).json({
          error: 'Ukuran gambar maksimal 5 MB.',
        });
        return;
      }

      const detected = detectImageFormatFromMagicBytes(buffer);
      if (!detected) {
        res.status(400).json({
          error: 'File gambar tidak valid (header PNG/JPEG/WebP tidak cocok).',
        });
        return;
      }

      const filename = `${randomUUID()}.${detected.ext}`;
      const safeRatio =
        typeof aspectRatio === 'string' && VALID_ASPECT_RATIOS.has(aspectRatio)
          ? aspectRatio
          : '1:1';

      // Prefer permanent public Vercel Blob CDN when configured (supports both OIDC + BLOB_STORE_ID and legacy BLOB_READ_WRITE_TOKEN)
      const blobStoreId = process.env.BLOB_STORE_ID?.trim();
      const blobReadWriteToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
      const rawOidcHeader = req.headers['x-vercel-oidc-token'];
      const vercelOidcToken =
        (typeof rawOidcHeader === 'string'
          ? rawOidcHeader
          : Array.isArray(rawOidcHeader)
            ? rawOidcHeader[0]
            : ''
        )?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();

      if (blobStoreId || blobReadWriteToken) {
        const blob = await put(`marketeam-media/${filename}`, buffer, {
          access: 'public',
          contentType: detected.mimeType,
          addRandomSuffix: false,
          ...(blobStoreId ? { storeId: blobStoreId } : {}),
          ...(vercelOidcToken ? { oidcToken: vercelOidcToken } : {}),
        });
        res.json({
          data: {
            imageUrl: blob.url,
            relativeUrl: blob.url,
            mimeType: detected.mimeType,
            aspectRatio: safeRatio,
            sizeBytes: buffer.length,
            storageType: 'vercel-blob',
          },
          model: 'vercel-blob',
        });
        return;
      }

      await mkdir(MEDIA_DIR, { recursive: true });
      const targetPath = path.resolve(MEDIA_DIR, filename);
      if (!targetPath.startsWith(MEDIA_DIR + path.sep)) {
        res.status(400).json({ error: 'Nama file media tidak valid.' });
        return;
      }

      await writeFile(targetPath, buffer);
      void pruneOldMediaFiles();

      const baseUrl = getPublicBaseUrl(req);
      const relativeUrl = `/api/media/${filename}`;
      const isVercelProd = Boolean(process.env.VERCEL);

      res.json({
        data: {
          imageUrl: `${baseUrl}${relativeUrl}`,
          relativeUrl,
          mimeType: detected.mimeType,
          aspectRatio: safeRatio,
          sizeBytes: buffer.length,
          storageType: 'ephemeral-tmp',
          storageWarning: isVercelProd
            ? 'Penyimpanan permanen Vercel Blob belum aktif di proyek ini. URL gambar sementara bisa hilang saat server restart — hubungkan Vercel Blob di Dashboard Vercel agar link Make.com selalu stabil.'
            : undefined,
        },
        model: 'media-host',
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal menyimpan file gambar.',
      });
    }
  });

  app.get('/api/media/:filename', async (req: Request, res: Response) => {
    try {
      const filename = String(req.params.filename || '');
      if (!MEDIA_FILENAME_RE.test(filename)) {
        res.status(400).json({ error: 'Invalid media identifier.' });
        return;
      }
      const resolved = path.resolve(MEDIA_DIR, filename);
      if (!resolved.startsWith(MEDIA_DIR + path.sep)) {
        res.status(403).json({ error: 'Forbidden media path.' });
        return;
      }
      const fileBytes = await readFile(resolved).catch(() => null);
      if (!fileBytes) {
        res.status(404).json({ error: 'Media not found.' });
        return;
      }
      const ext = filename.split('.').pop()?.toLowerCase();
      const mimeType =
        ext === 'jpg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';

      res.setHeader('Content-Type', mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.send(fileBytes);
    } catch {
      res.status(500).json({ error: 'Failed to serve media.' });
    }
  });

  app.get('/api/media/video-upload-mode', (req: Request, res: Response) => {
    const { blobStoreId, blobReadWriteToken, webhookPublicKey } = extractVercelBlobEnv(req);
    const mode: 'presigned' | 'client-token' | 'url-only' =
      blobStoreId && webhookPublicKey
        ? 'presigned'
        : blobReadWriteToken
          ? 'client-token'
          : 'url-only';
    const imageStorage: 'vercel-blob' | 'ephemeral-tmp' =
      blobStoreId || blobReadWriteToken ? 'vercel-blob' : 'ephemeral-tmp';
    res.json({
      data: {
        mode,
        imageStorage,
        isVercelProduction: Boolean(process.env.VERCEL),
        maxSizeMb: Math.round(MAX_VIDEO_UPLOAD_BYTES / (1024 * 1024)),
        allowedContentTypes: ALLOWED_VIDEO_CONTENT_TYPES,
      },
      model: 'vercel-blob-video',
    });
  });

  app.post(
    '/api/media/video-upload-token',
    async (req: AuthenticatedApiRequest, res: Response, next) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const eventType = typeof body.type === 'string' ? body.type : '';
      // Vercel Blob's server-to-server upload-completed callback is verified cryptographically by handleUpload/handleUploadPresigned
      if (eventType === 'blob.upload-completed') {
        next();
        return;
      }
      await requireFirebaseAuth(req, res, () => {
        mediaRateLimiter(req, res, () => {
          void requireActiveSubscriptionAndCredits(req, res, next);
        });
      });
    },
    async (req: AuthenticatedApiRequest, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const eventType = typeof body.type === 'string' ? body.type : '';

      if (eventType !== 'blob.upload-completed' && !isSameOriginBrowserRequest(req)) {
        res.status(403).json({ error: 'Cross-origin atau non-browser video upload token request ditolak.' });
        return;
      }

      const payloadObj =
        body.payload && typeof body.payload === 'object'
          ? (body.payload as Record<string, unknown>)
          : null;

      if (
        eventType === 'blob.generate-presigned-url' ||
        eventType === 'blob.generate-client-token'
      ) {
        const pathname = typeof payloadObj?.pathname === 'string' ? payloadObj.pathname.trim() : '';
        if (!pathname || pathname.includes('..') || !VIDEO_BLOB_PATHNAME_RE.test(pathname)) {
          res.status(400).json({
            error:
              'Nama file video tidak valid. Gunakan format .mp4, .mov, atau .webm di folder marketeam-video/.',
          });
          return;
        }
      }

      const { blobStoreId, blobReadWriteToken, webhookPublicKey, vercelOidcToken } =
        extractVercelBlobEnv(req);

      if (eventType === 'blob.generate-presigned-url') {
        if (!blobStoreId || !webhookPublicKey) {
          res.status(400).json({
            error:
              'Direct Upload Video Vercel Blob (OIDC) belum aktif di server ini. Deploy ke Vercel dengan Vercel Blob Store terhubung atau tempel URL video HTTPS langsung.',
          });
          return;
        }

        const jsonResponse = await handleUploadPresigned({
          body: body as unknown as HandleUploadPresignedBody,
          request: req,
          webhookPublicKey,
          getSignedToken: async (pathname) => {
            if (!VIDEO_BLOB_PATHNAME_RE.test(pathname) || pathname.includes('..')) {
              throw new Error('Pathname video tidak diizinkan.');
            }
            const validUntil = Date.now() + 15 * 60 * 1000;
            const token = await issueSignedToken({
              pathname,
              operations: ['put'],
              allowedContentTypes: ALLOWED_VIDEO_CONTENT_TYPES,
              maximumSizeInBytes: MAX_VIDEO_UPLOAD_BYTES,
              validUntil,
              storeId: blobStoreId,
              ...(vercelOidcToken ? { oidcToken: vercelOidcToken } : {}),
            });
            return {
              token,
              urlOptions: {
                allowedContentTypes: ALLOWED_VIDEO_CONTENT_TYPES,
                maximumSizeInBytes: MAX_VIDEO_UPLOAD_BYTES,
                addRandomSuffix: false,
                validUntil,
              },
            };
          },
        });
        res.json(jsonResponse);
        return;
      }

      if (eventType === 'blob.generate-client-token') {
        if (!blobReadWriteToken) {
          res.status(400).json({
            error:
              'Token upload video Vercel Blob belum dikonfigurasi di lingkungan ini. Gunakan URL video HTTPS langsung atau deploy ke Vercel.',
          });
          return;
        }
        const jsonResponse = await handleUpload({
          body: body as unknown as HandleUploadBody,
          request: req,
          token: blobReadWriteToken,
          onBeforeGenerateToken: async (pathname) => {
            if (!VIDEO_BLOB_PATHNAME_RE.test(pathname) || pathname.includes('..')) {
              throw new Error('Pathname video tidak diizinkan.');
            }
            return {
              allowedContentTypes: ALLOWED_VIDEO_CONTENT_TYPES,
              maximumSizeInBytes: MAX_VIDEO_UPLOAD_BYTES,
              addRandomSuffix: false,
              validUntil: Date.now() + 15 * 60 * 1000,
            };
          },
        });
        res.json(jsonResponse);
        return;
      }

      if (eventType === 'blob.upload-completed') {
        if (webhookPublicKey) {
          const jsonResponse = await handleUploadPresigned({
            body: body as unknown as HandleUploadPresignedBody,
            request: req,
            webhookPublicKey,
            getSignedToken: async () => {
              throw new Error('Unexpected token issuance during upload-completed callback.');
            },
            onUploadCompleted: async () => undefined,
          });
          res.json(jsonResponse);
          return;
        }
        if (blobReadWriteToken) {
          const jsonResponse = await handleUpload({
            body: body as unknown as HandleUploadBody,
            request: req,
            token: blobReadWriteToken,
            onBeforeGenerateToken: async () => {
              throw new Error('Unexpected token issuance during upload-completed callback.');
            },
            onUploadCompleted: async () => undefined,
          });
          res.json(jsonResponse);
          return;
        }
      }

      res.status(400).json({ error: 'Jenis event upload video tidak dikenali.' });
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyiapkan token Direct Upload Video Vercel Blob.',
      });
    }
  });

  app.get('/api/blueprint', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'private, no-store');

    let isAdmin = false;
    const token = extractBearerToken(req);
    if (token) {
      try {
        const verified = await verifyFirebaseIdToken(token);
        isAdmin = isSuperAdminEmail(verified.email);
      } catch {
        isAdmin = false;
      }
    }

    if (isAdmin) {
      res.json({
        accessTier: 'super_admin',
        isRedacted: false,
        models: AGENT_MODELS,
        prompts: VALID_AGENTS.map((key) => ({
          key,
          title: AGENT_METADATA[key].title,
          model: AGENT_MODELS[key],
          roleSummary: AGENT_METADATA[key].roleSummary,
          systemPrompt: RAW_SYSTEM_PROMPTS[key],
        })),
        brandBrainSchemaExample: BRAND_BRAIN_PRESETS[0],
        campaignOutputSchemaOutline: AGENT_RESPONSE_SCHEMAS,
      });
      return;
    }

    const publicModels = Object.fromEntries(
      VALID_AGENTS.map((key) => [key, 'Managed AI Agent'])
    ) as Record<AgentKey, string>;

    const neutralBrandExample: BrandBrain = {
      id: 'sample-brand-brain',
      brandName: 'Contoh Brand Bisnis Anda',
      brandMode: 'business',
      industryNiche: 'Bisnis & Layanan Modern',
      productDetails: 'Produk atau layanan utama dengan manfaat yang jelas, terukur, dan relevan.',
      usp: 'Kualitas konsisten, proses mudah, dan pendampingan ramah untuk pelanggan.',
      targetAudience: {
        demographics: 'Pemilik usaha & profesional usia 24-45 tahun di Indonesia',
        psychographics: 'Mencari solusi praktis, terpercaya, dan hemat waktu',
        corePainPoints: [
          'Sulit menjaga konsistensi konten setiap minggu',
          'Pesan promosi kurang tajam dan jarang menghasilkan leads',
        ],
      },
      toneOfVoice: {
        style: 'Jelas, hangat, terstruktur, dan solutif',
        doUse: ['Langkah praktis', 'Studi kasus nyata', 'Ajakan diskusi ramah'],
        avoidWords: ['Klaim berlebihan', 'Jargon rumit tanpa penjelasan'],
      },
      competitors: ['Kompetitor A', 'Kompetitor B'],
      defaultLanguage: 'id',
      updatedAt: new Date().toISOString(),
    };

    const publicSchemaSummary = Object.fromEntries(
      Object.entries(AGENT_RESPONSE_SCHEMAS).map(([agentName, schema]) => {
        const props =
          schema && typeof schema === 'object' && 'properties' in schema && schema.properties && typeof schema.properties === 'object'
            ? Object.keys(schema.properties as Record<string, unknown>)
            : [];
        return [
          agentName,
          {
            type: 'structured_json_contract',
            topLevelFields: props,
          },
        ];
      })
    );

    res.json({
      accessTier: 'public_summary',
      isRedacted: true,
      models: publicModels,
      prompts: VALID_AGENTS.map((key) => ({
        key,
        title: AGENT_METADATA[key].title,
        model: 'Managed AI Agent',
        roleSummary: AGENT_METADATA[key].roleSummary,
        systemPrompt:
          'Prompt sistem lengkap dilindungi di sisi server untuk menjaga kualitas & kekayaan intelektual MARKETEAM. Masuk sebagai Super Admin untuk melihat teks prompt penuh.',
      })),
      brandBrainSchemaExample: neutralBrandExample,
      campaignOutputSchemaOutline: publicSchemaSummary,
    });
  });

  const sanitizeAlgorithmRules = (raw: unknown): string[] | undefined => {
    if (!Array.isArray(raw)) return undefined;
    const clean = raw
      .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
      .map((r) => r.trim().slice(0, 240))
      .slice(0, 15);
    return clean.length > 0 ? clean : undefined;
  };

  app.post('/api/orchestrator/brief', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        goal,
        adObjective,
        language,
        marketRegion,
        performanceMemory,
        channelMix,
        activeAlgorithmRules,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration with brandName is required.' });
        return;
      }
      if (typeof goal !== 'string' || !goal.trim()) {
        res.status(400).json({ error: 'Campaign goal is required.' });
        return;
      }
      const data = await runOrchestratorBrief({
        brand,
        goal: goal.trim(),
        adObjective: normalizeObjective(adObjective),
        language: normalizeLanguage(language),
        marketRegion: sanitizeMarketRegion(marketRegion),
        performanceMemory: sanitizePerformanceMemory(performanceMemory),
        channelMix: channelMix ? sanitizeCampaignChannelMix(channelMix) : undefined,
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: AGENT_MODELS.orchestrator });
    } catch (err) {
      sendAgentError(res, err, 'Orchestrator failed.');
    }
  });

  app.post('/api/agents/researcher', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        goal,
        orchestratorBrief,
        language,
        useSearchGrounding,
        marketRegion,
        referenceUrls,
        performanceMemory,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof goal !== 'string' || !goal.trim()) {
        res.status(400).json({ error: 'Campaign goal is required.' });
        return;
      }
      const data = await runMarketResearcher({
        brand,
        goal: goal.trim(),
        orchestratorBrief,
        language: normalizeLanguage(language),
        useSearchGrounding: Boolean(useSearchGrounding),
        marketRegion: sanitizeMarketRegion(marketRegion),
        referenceUrls: sanitizeReferenceUrls(referenceUrls),
        performanceMemory: sanitizePerformanceMemory(performanceMemory),
      });
      res.json({ data, model: AGENT_MODELS.researcher });
    } catch (err) {
      sendAgentError(res, err, 'Market Researcher failed.');
    }
  });

  const sanitizeContentReferenceUrls = (raw: unknown): string[] =>
    Array.isArray(raw)
      ? Array.from(
          new Set(
            raw
              .map((u) => sanitizePublicUrl(u))
              .filter((u): u is string => Boolean(u))
          )
        ).slice(0, 3)
      : [];

  const normalizeContentEvidenceAngle = (raw: unknown): ContentEvidenceAngle => {
    if (raw === 'opinion-review' || raw === 'data-education' || raw === 'comparison') {
      return raw;
    }
    return 'balanced';
  };

  app.post('/api/agents/copywriter', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        goal,
        orchestratorBrief,
        marketResearch,
        referenceUrls,
        includeDataComparison,
        evidenceAngle,
        marketRegion,
        language,
        channelMix,
        activeAlgorithmRules,
        includeAbHooks,
        performanceMemory,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof goal !== 'string' || !goal.trim()) {
        res.status(400).json({ error: 'Campaign goal is required.' });
        return;
      }
      const data = await runContentCopywriter({
        brand,
        goal: goal.trim(),
        orchestratorBrief,
        marketResearch,
        referenceUrls: sanitizeContentReferenceUrls(referenceUrls),
        includeDataComparison: Boolean(includeDataComparison),
        evidenceAngle: normalizeContentEvidenceAngle(evidenceAngle),
        marketRegion:
          typeof marketRegion === 'string' && marketRegion.trim()
            ? marketRegion.trim().slice(0, 80)
            : undefined,
        language: normalizeLanguage(language),
        channelMix: channelMix ? sanitizeCampaignChannelMix(channelMix) : undefined,
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
        includeAbHooks: includeAbHooks === false ? false : true,
        performanceMemory: sanitizePerformanceMemory(performanceMemory),
      });
      res.json({ data, model: AGENT_MODELS.copywriter });
    } catch (err) {
      sendAgentError(res, err, 'Copywriter failed.');
    }
  });

  app.post('/api/agents/ads', async (req: Request, res: Response) => {
    try {
      const { brand, goal, adObjective, orchestratorBrief, marketResearch, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof goal !== 'string' || !goal.trim()) {
        res.status(400).json({ error: 'Campaign goal is required.' });
        return;
      }
      const data = await runPerformanceAds({
        brand,
        goal: goal.trim(),
        adObjective: normalizeObjective(adObjective),
        orchestratorBrief,
        marketResearch,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.ads });
    } catch (err) {
      sendAgentError(res, err, 'Performance Ads agent failed.');
    }
  });

  app.post('/api/agents/seo', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        seedKeyword,
        searchIntent,
        campaignContext,
        outputFormat,
        sourceQueueDraft,
        reframeAuthority,
        referenceUrls,
        includeDataComparison,
        evidenceAngle,
        marketRegion,
        language,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof seedKeyword !== 'string' || !seedKeyword.trim()) {
        res.status(400).json({ error: 'Seed keyword is required.' });
        return;
      }
      const normalizedFormat =
        outputFormat === 'youtube-script' || outputFormat === 'short-video-script'
          ? outputFormat
          : 'blog-article';
      const normalizedDraft =
        sourceQueueDraft &&
        typeof sourceQueueDraft === 'object' &&
        typeof sourceQueueDraft.body === 'string' &&
        sourceQueueDraft.body.trim()
          ? {
              id: typeof sourceQueueDraft.id === 'string' ? sourceQueueDraft.id : undefined,
              title:
                typeof sourceQueueDraft.title === 'string'
                  ? sourceQueueDraft.title.trim()
                  : seedKeyword.trim(),
              channel:
                typeof sourceQueueDraft.channel === 'string'
                  ? sourceQueueDraft.channel.trim()
                  : 'Instagram',
              contentType:
                typeof sourceQueueDraft.contentType === 'string'
                  ? sourceQueueDraft.contentType.trim()
                  : 'Content Queue',
              body: sourceQueueDraft.body.trim().slice(0, 4000),
            }
          : undefined;

      const data = await runSeoWriter({
        brand,
        seedKeyword: seedKeyword.trim(),
        searchIntent:
          typeof searchIntent === 'string' && searchIntent.trim()
            ? searchIntent.trim()
            : 'Informational to Commercial Investigation',
        campaignContext: typeof campaignContext === 'string' ? campaignContext : undefined,
        outputFormat: normalizedFormat,
        sourceQueueDraft: normalizedDraft,
        reframeAuthority: Boolean(reframeAuthority),
        referenceUrls: sanitizeContentReferenceUrls(referenceUrls),
        includeDataComparison: Boolean(includeDataComparison),
        evidenceAngle: normalizeContentEvidenceAngle(evidenceAngle),
        marketRegion:
          typeof marketRegion === 'string' && marketRegion.trim()
            ? marketRegion.trim().slice(0, 80)
            : undefined,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.seo });
    } catch (err) {
      sendAgentError(res, err, 'SEO Writer failed.');
    }
  });

  app.post('/api/agents/seo-optimize-manual', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        manualTitle,
        manualArticleText,
        targetKeyword,
        searchIntent,
        optimizeMode,
        outputFormat,
        reframeAuthority,
        language,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan.' });
        return;
      }
      if (typeof manualArticleText !== 'string' || manualArticleText.trim().length < 60) {
        res.status(400).json({
          error: 'Naskah manual minimal 60 karakter agar AI dapat melakukan audit dan optimasi SEO.',
        });
        return;
      }

      const normalizedMode = optimizeMode === 'deep-rewrite' ? 'deep-rewrite' : 'light-polish';
      const normalizedFormat =
        outputFormat === 'youtube-script' || outputFormat === 'short-video-script'
          ? outputFormat
          : 'blog-article';

      const data = await runManualArticleSeoOptimizer({
        brand,
        manualTitle:
          typeof manualTitle === 'string' && manualTitle.trim()
            ? manualTitle.trim().slice(0, 200)
            : undefined,
        manualArticleText: manualArticleText.trim().slice(0, 25_000),
        targetKeyword:
          typeof targetKeyword === 'string' && targetKeyword.trim()
            ? targetKeyword.trim().slice(0, 180)
            : undefined,
        searchIntent:
          typeof searchIntent === 'string' && searchIntent.trim()
            ? searchIntent.trim().slice(0, 120)
            : 'Informational (Edukasi & Panduan)',
        optimizeMode: normalizedMode,
        outputFormat: normalizedFormat,
        reframeAuthority: Boolean(reframeAuthority),
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.seo });
    } catch (err) {
      sendAgentError(res, err, 'Manual SEO Optimizer failed.');
    }
  });

  app.post('/api/agents/article-to-reels', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        articleTitle,
        articleMarkdown,
        seedKeyword,
        durationSec,
        mode,
        customFocus,
        language,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan.' });
        return;
      }
      if (typeof articleMarkdown !== 'string' || articleMarkdown.trim().length < 80) {
        res.status(400).json({
          error: 'Isi Artikel Blog SEO minimal 80 karakter diperlukan untuk konversi ke Reels/TikTok.',
        });
        return;
      }
      const safeDuration: ArticleToReelsDuration =
        Number(durationSec) === 45 ? 45 : Number(durationSec) === 90 ? 90 : 60;
      const safeMode: ArticleToReelsMode =
        mode === 'series-3-part' ? 'series-3-part' : 'single-core';
      const safeTitle =
        typeof articleTitle === 'string' && articleTitle.trim()
          ? articleTitle.trim().slice(0, 180)
          : typeof seedKeyword === 'string' && seedKeyword.trim()
            ? seedKeyword.trim().slice(0, 180)
            : brand.brandName;

      const data = await runArticleToReelsConverter({
        brand,
        articleTitle: safeTitle,
        articleMarkdown: articleMarkdown.trim().slice(0, 16_000),
        seedKeyword: typeof seedKeyword === 'string' ? seedKeyword.trim().slice(0, 180) : undefined,
        durationSec: safeDuration,
        mode: safeMode,
        customFocus:
          typeof customFocus === 'string' && customFocus.trim()
            ? customFocus.trim().slice(0, 320)
            : undefined,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal mengonversi Artikel Blog SEO ke Script Reels / TikTok.');
    }
  });

  app.post('/api/agents/facebook-editorial-summary', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        articleTitle,
        articleMarkdown,
        seedKeyword,
        articleUrl,
        urlSlug,
        language,
        activeAlgorithmRules,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan.' });
        return;
      }
      if (typeof articleMarkdown !== 'string' || articleMarkdown.trim().length < 80) {
        res.status(400).json({
          error: 'Isi Artikel Blog SEO minimal 80 karakter diperlukan untuk membuat Ringkasan Editorial Facebook.',
        });
        return;
      }
      const safeTitle =
        typeof articleTitle === 'string' && articleTitle.trim()
          ? articleTitle.trim().slice(0, 180)
          : typeof seedKeyword === 'string' && seedKeyword.trim()
            ? seedKeyword.trim().slice(0, 180)
            : brand.brandName;
      const safeArticleUrl =
        typeof articleUrl === 'string' && /^https?:\/\//i.test(articleUrl.trim())
          ? articleUrl.trim().slice(0, 400)
          : undefined;
      const safeSlug =
        typeof urlSlug === 'string' && urlSlug.trim() ? urlSlug.trim().slice(0, 140) : undefined;

      const data = await runFacebookEditorialSummary({
        brand,
        articleTitle: safeTitle,
        articleMarkdown: articleMarkdown.trim().slice(0, 16_000),
        seedKeyword: typeof seedKeyword === 'string' ? seedKeyword.trim().slice(0, 180) : undefined,
        articleUrl: safeArticleUrl,
        urlSlug: safeSlug,
        language: normalizeLanguage(language),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal membuat Ringkasan Editorial Facebook Page.');
    }
  });

  app.post('/api/agents/threads-story', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        topicOrPremise,
        sourceTitle,
        sourceBody,
        perspective,
        storyStyle,
        postCount,
        language,
        activeAlgorithmRules,
      } = req.body ?? {};

      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan.' });
        return;
      }

      const safePremise =
        typeof topicOrPremise === 'string' ? topicOrPremise.trim().slice(0, 2000) : '';
      const safeSourceTitle =
        typeof sourceTitle === 'string' ? sourceTitle.trim().slice(0, 200) : '';
      const safeSourceBody =
        typeof sourceBody === 'string' ? sourceBody.trim().slice(0, 6500) : '';

      if (safePremise.length < 8 && safeSourceBody.length < 20 && safeSourceTitle.length < 6) {
        res.status(400).json({
          error: 'Tulis ide/premis cerita minimal 8 karakter atau pilih draft konten sumber terlebih dahulu.',
        });
        return;
      }

      const safePerspective: ThreadsStoryPerspective =
        perspective === 'personal-aku' || perspective === 'practitioner-case'
          ? perspective
          : 'auto';
      const safeStoryStyle: ThreadsStoryStyle =
        storyStyle === 'real-case' ||
        storyStyle === 'unpopular-opinion' ||
        storyStyle === 'discussion-spark'
          ? storyStyle
          : 'micro-story';
      const parsedCount = Number(postCount);
      const safePostCount = Number.isFinite(parsedCount)
        ? Math.max(3, Math.min(7, Math.round(parsedCount)))
        : 5;

      const data = await runThreadsStoryGenerator({
        brand,
        topicOrPremise: safePremise || undefined,
        sourceTitle: safeSourceTitle || undefined,
        sourceBody: safeSourceBody || undefined,
        perspective: safePerspective,
        storyStyle: safeStoryStyle,
        postCount: safePostCount,
        language: normalizeLanguage(language),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal membuat utas cerita Threads.');
    }
  });

  function sanitizeCharacterAsset(raw: unknown): BrandCharacterAsset | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const obj = raw as Record<string, unknown>;
    const dnaPromptEn = typeof obj.dnaPromptEn === 'string' ? obj.dnaPromptEn.trim().slice(0, 1200) : '';
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 80) : '';
    if (!dnaPromptEn || !name) return undefined;
    return {
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 80) : 'char_active',
      name,
      roleLabel: typeof obj.roleLabel === 'string' ? obj.roleLabel.trim().slice(0, 80) : '',
      referenceHint:
        typeof obj.referenceHint === 'string' && obj.referenceHint.trim()
          ? obj.referenceHint.trim().slice(0, 160)
          : undefined,
      dnaPromptEn,
      dnaSummaryId: typeof obj.dnaSummaryId === 'string' ? obj.dnaSummaryId.trim().slice(0, 600) : '',
      wardrobeSignature:
        typeof obj.wardrobeSignature === 'string' ? obj.wardrobeSignature.trim().slice(0, 320) : '',
      antiDriftRules:
        typeof obj.antiDriftRules === 'string' ? obj.antiDriftRules.trim().slice(0, 420) : '',
      flowIngredientTip:
        typeof obj.flowIngredientTip === 'string' ? obj.flowIngredientTip.trim().slice(0, 360) : '',
      updatedAt:
        typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
          ? obj.updatedAt.trim().slice(0, 64)
          : new Date().toISOString(),
    };
  }

  app.post('/api/agents/broll-director', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        title,
        inputMode,
        sourceText,
        aspectRatio,
        visualStyle,
        customDirection,
        characterAsset,
        language,
      } = req.body ?? {};
      if (typeof sourceText !== 'string' || sourceText.trim().length < 30) {
        res.status(400).json({
          error: 'Masukkan naskah script atau isi file .srt minimal 30 karakter untuk menyusun B-Roll.',
        });
        return;
      }
      const safeInputMode: BRollInputMode = inputMode === 'srt' ? 'srt' : 'script';
      const safeAspectRatio: BRollAspectRatio = aspectRatio === '16:9' ? '16:9' : '9:16';
      const safeVisualStyle: BRollVisualStyle =
        visualStyle === 'clean-studio-commercial' || visualStyle === 'editorial-lifestyle'
          ? visualStyle
          : 'cinematic-documentary';
      const safeTitle =
        typeof title === 'string' && title.trim()
          ? title.trim().slice(0, 180)
          : isValidBrand(brand)
            ? brand.brandName
            : 'Video B-Roll Plan';

      const data = await runBRollDirector({
        brand: isValidBrand(brand) ? brand : undefined,
        title: safeTitle,
        inputMode: safeInputMode,
        sourceText: sourceText.trim().slice(0, 18_000),
        aspectRatio: safeAspectRatio,
        visualStyle: safeVisualStyle,
        customDirection:
          typeof customDirection === 'string' && customDirection.trim()
            ? customDirection.trim().slice(0, 320)
            : undefined,
        characterAsset: sanitizeCharacterAsset(characterAsset),
        language: normalizeLanguage(language),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal menyusun rencana B-Roll & prompt Google Flow.');
    }
  });

  app.post('/api/agents/news-to-content', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        newsUrl,
        pastedText,
        formats,
        perspective,
        includeSourceAttribution,
        customAngle,
        language,
      } = req.body ?? {};

      if (!brand || typeof brand !== 'object') {
        res.status(400).json({ error: 'Profil Brand Brain wajib disertakan.' });
        return;
      }

      let safeUrl = '';
      if (typeof newsUrl === 'string' && newsUrl.trim()) {
        const trimmedUrl = newsUrl.trim();
        if (trimmedUrl.length > 1000) {
          res.status(400).json({ error: 'URL berita terlalu panjang (maksimal 1000 karakter).' });
          return;
        }
        try {
          const parsed = new URL(trimmedUrl);
          if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            res.status(400).json({ error: 'Link berita harus diawali dengan https:// atau http://.' });
            return;
          }
          const host = parsed.hostname.toLowerCase();
          if (
            host === 'localhost' ||
            host.endsWith('.local') ||
            host.endsWith('.internal') ||
            !host.includes('.') ||
            (isIP(host) && isPrivateOrReservedIp(host))
          ) {
            res.status(400).json({ error: 'Gunakan link situs berita publik yang valid.' });
            return;
          }
          safeUrl = parsed.toString();
        } catch {
          res.status(400).json({ error: 'Format link berita tidak valid. Pastikan diawali https://.' });
          return;
        }
      }

      const safePastedText =
        typeof pastedText === 'string' ? pastedText.trim().slice(0, 18_000) : '';

      if (!safeUrl && safePastedText.length < 60) {
        res.status(400).json({
          error: 'Tempel link berita yang valid atau tempel teks berita minimal 60 karakter.',
        });
        return;
      }

      const ALLOWED_FORMATS = new Set<NewsToContentFormat>([
        'carousel',
        'reels_script',
        'feed_caption',
        'whatsapp_broadcast',
        'article_summary',
      ]);
      const requestedFormats: NewsToContentFormat[] = Array.isArray(formats)
        ? Array.from(
            new Set(
              formats.filter((f): f is NewsToContentFormat => ALLOWED_FORMATS.has(f))
            )
          ).slice(0, 5)
        : [];
      const safeFormats: NewsToContentFormat[] =
        requestedFormats.length > 0
          ? requestedFormats
          : ['carousel', 'reels_script', 'feed_caption', 'whatsapp_broadcast'];

      const ALLOWED_PERSPECTIVES = new Set<NewsToContentPerspective>([
        'official_org',
        'community_story',
        'educational_highlight',
      ]);
      const safePerspective: NewsToContentPerspective = ALLOWED_PERSPECTIVES.has(perspective)
        ? perspective
        : 'community_story';

      const safeLanguage: OutputLanguage = language === 'en' ? 'en' : 'id';
      const data = await runNewsToContentAgent({
        brand: brand as BrandBrain,
        newsUrl: safeUrl || undefined,
        pastedText: safePastedText || undefined,
        formats: safeFormats,
        perspective: safePerspective,
        includeSourceAttribution: includeSourceAttribution !== false,
        customAngle: typeof customAngle === 'string' ? customAngle.trim().slice(0, 500) : undefined,
        language: safeLanguage,
      });

      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal merangkum berita menjadi konten siap pakai.');
    }
  });

  app.post('/api/agents/youtube-to-content', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        youtubeUrl,
        startTime,
        endTime,
        pastedTranscript,
        formats,
        perspective,
        splitMode,
        includeSourceAttribution,
        customAngle,
        language,
      } = req.body ?? {};

      if (!brand || typeof brand !== 'object') {
        res.status(400).json({ error: 'Profil Brand Brain wajib disertakan.' });
        return;
      }

      let safeYoutubeUrl = '';
      if (typeof youtubeUrl === 'string' && youtubeUrl.trim()) {
        const parsedYt = parseCanonicalYoutubeUrl(youtubeUrl);
        if (!parsedYt) {
          res.status(400).json({
            error:
              'Link YouTube tidak valid. Gunakan link video YouTube publik (youtube.com/watch?v=..., youtu.be/..., atau youtube.com/shorts/...).',
          });
          return;
        }
        safeYoutubeUrl = parsedYt.canonicalUrl;
      }

      const safePastedTranscript =
        typeof pastedTranscript === 'string' ? pastedTranscript.trim().slice(0, 18_000) : '';

      if (!safeYoutubeUrl && safePastedTranscript.length < 60) {
        res.status(400).json({
          error:
            'Tempel link video YouTube yang valid atau tempel transkrip/catatan video minimal 60 karakter.',
        });
        return;
      }

      const TIMESTAMP_PATTERN = /^\d{1,2}:\d{2}(?::\d{2})?$/;
      const safeStartTime =
        typeof startTime === 'string' && startTime.trim() ? startTime.trim() : undefined;
      const safeEndTime =
        typeof endTime === 'string' && endTime.trim() ? endTime.trim() : undefined;

      if (safeStartTime && !TIMESTAMP_PATTERN.test(safeStartTime)) {
        res.status(400).json({
          error: 'Format waktu mulai tidak valid. Gunakan MM:SS atau HH:MM:SS (contoh: 04:00).',
        });
        return;
      }
      if (safeEndTime && !TIMESTAMP_PATTERN.test(safeEndTime)) {
        res.status(400).json({
          error: 'Format waktu selesai tidak valid. Gunakan MM:SS atau HH:MM:SS (contoh: 10:30).',
        });
        return;
      }

      const ALLOWED_FORMATS = new Set<YoutubeToContentFormat>([
        'carousel',
        'reels_script',
        'feed_caption',
        'whatsapp_broadcast',
        'article_summary',
      ]);
      const requestedFormats: YoutubeToContentFormat[] = Array.isArray(formats)
        ? Array.from(
            new Set(
              formats.filter((f): f is YoutubeToContentFormat => ALLOWED_FORMATS.has(f))
            )
          ).slice(0, 5)
        : [];
      const safeFormats: YoutubeToContentFormat[] =
        requestedFormats.length > 0 ? requestedFormats : ['carousel', 'reels_script', 'feed_caption'];

      const ALLOWED_PERSPECTIVES = new Set<YoutubeToContentPerspective>([
        'practitioner_adaptation',
        'step_by_step_tutorial',
        'key_takeaways',
      ]);
      const safePerspective: YoutubeToContentPerspective = ALLOWED_PERSPECTIVES.has(perspective)
        ? perspective
        : 'practitioner_adaptation';

      const safeSplitMode: YoutubeToContentSplitMode =
        splitMode === 'split_3_ideas' ? 'split_3_ideas' : 'single_angle';

      const safeLanguage: OutputLanguage = language === 'en' ? 'en' : 'id';

      const data = await runYoutubeToContentAgent({
        brand: brand as BrandBrain,
        youtubeUrl: safeYoutubeUrl || undefined,
        startTime: safeStartTime,
        endTime: safeEndTime,
        pastedTranscript: safePastedTranscript || undefined,
        formats: safeFormats,
        perspective: safePerspective,
        splitMode: safeSplitMode,
        includeSourceAttribution: includeSourceAttribution !== false,
        customAngle:
          typeof customAngle === 'string' ? customAngle.trim().slice(0, 500) : undefined,
        language: safeLanguage,
      });

      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal merangkum video YouTube menjadi naskah konten.');
    }
  });

  app.post('/api/agents/quick-daily-story', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        storyTheme,
        topicHint,
        recentQueueTitles,
        variationSeed,
        language,
        activeAlgorithmRules,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan.' });
        return;
      }

      const ALLOWED_THEMES = new Set<QuickStoryTheme>([
        'auto-surprise',
        'poll-debate',
        'quiz-myth',
        'bts-diary',
        'qa-curhat',
        'soft-cta',
      ]);
      const safeTheme: QuickStoryTheme = ALLOWED_THEMES.has(storyTheme)
        ? storyTheme
        : 'auto-surprise';
      const safeTopicHint =
        typeof topicHint === 'string' && topicHint.trim()
          ? topicHint.trim().slice(0, 280)
          : undefined;
      const safeRecentTitles = Array.isArray(recentQueueTitles)
        ? recentQueueTitles
            .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
            .slice(0, 12)
            .map((t) => t.trim().slice(0, 110))
        : undefined;
      const safeVariationSeed =
        typeof variationSeed === 'string' && variationSeed.trim()
          ? variationSeed.trim().slice(0, 60)
          : undefined;

      const data = await runQuickDailyStoryGenerator({
        brand,
        storyTheme: safeTheme,
        topicHint: safeTopicHint,
        recentQueueTitles: safeRecentTitles,
        variationSeed: safeVariationSeed,
        language: normalizeLanguage(language),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });

      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal membuat ide paket Instagram Story harian.');
    }
  });

  app.post('/api/agents/research/algorithm-radar', async (req: Request, res: Response) => {
    try {
      const { brand, platform, focusNote, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan untuk Radar Algoritma.' });
        return;
      }
      const allowedPlatforms = new Set<AlgorithmRadarPlatform>(ALGORITHM_RADAR_PLATFORMS);
      const safePlatform: AlgorithmRadarPlatform = allowedPlatforms.has(platform)
        ? platform
        : 'Instagram';
      const data = await runAlgorithmRadar({
        brand,
        platform: safePlatform,
        focusNote:
          typeof focusNote === 'string' && focusNote.trim()
            ? focusNote.trim().slice(0, 280)
            : undefined,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal memindai pembaruan algoritma platform.');
    }
  });

  app.post('/api/agents/research/competitor-gap', async (req: Request, res: Response) => {
    try {
      const { brand, customCompetitors, focusNote, language, activeAlgorithmRules } =
        req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan untuk Radar Kompetitor.' });
        return;
      }
      const safeCustomCompetitors = Array.isArray(customCompetitors)
        ? customCompetitors
            .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
            .map((c) => c.trim().slice(0, 100))
            .slice(0, 6)
        : undefined;
      const data = await runCompetitorGapResearch({
        brand,
        customCompetitors: safeCustomCompetitors,
        focusNote:
          typeof focusNote === 'string' && focusNote.trim()
            ? focusNote.trim().slice(0, 280)
            : undefined,
        language: normalizeLanguage(language),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal memindai pola kompetitor & celah konten.');
    }
  });

  app.post('/api/agents/research/audience-voice', async (req: Request, res: Response) => {
    try {
      const { brand, focusTopic, language, activeAlgorithmRules, performanceMemory } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan untuk Riset Suara Audiens.' });
        return;
      }
      const data = await runAudienceVoiceResearch({
        brand,
        focusTopic:
          typeof focusTopic === 'string' && focusTopic.trim()
            ? focusTopic.trim().slice(0, 200)
            : undefined,
        language: normalizeLanguage(language),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
        performanceMemory: sanitizePerformanceMemory(performanceMemory),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal memindai tren & pertanyaan nyata audiens.');
    }
  });

  app.post('/api/agents/auto-match-slide-photos', async (req: Request, res: Response) => {
    try {
      const { brand, contentTitle, isStoryMode, slides, candidates, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan.' });
        return;
      }
      if (!Array.isArray(slides) || slides.length === 0) {
        res.status(400).json({ error: 'Daftar slide/frame tidak boleh kosong.' });
        return;
      }
      if (!Array.isArray(candidates) || candidates.length === 0) {
        res.status(400).json({ error: 'Belum ada foto kandidat dari folder Google Drive.' });
        return;
      }

      const safeSlides: SlidePhotoAutoMatchSlideInput[] = slides
        .slice(0, 10)
        .map((s: unknown, idx: number) => {
          const obj = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
          return {
            index: idx,
            role: typeof obj.role === 'string' ? obj.role.slice(0, 24) : 'content',
            kicker: typeof obj.kicker === 'string' ? obj.kicker.trim().slice(0, 60) : '',
            headline: typeof obj.headline === 'string' ? obj.headline.trim().slice(0, 140) : '',
            body: typeof obj.body === 'string' ? obj.body.trim().slice(0, 220) : '',
            photoLayout:
              typeof obj.photoLayout === 'string'
                ? (obj.photoLayout.trim().slice(0, 40) as SlidePhotoAutoMatchSlideInput['photoLayout'])
                : undefined,
            needsSecondaryPhoto: Boolean(obj.needsSecondaryPhoto),
          };
        });

      const safeCandidates: DrivePhotoCandidate[] = candidates
        .slice(0, 60)
        .map((c: unknown) => {
          const obj = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
          return {
            id: typeof obj.id === 'string' ? obj.id.trim().slice(0, 160) : '',
            name: typeof obj.name === 'string' ? obj.name.trim().slice(0, 180) : '',
            folderName: typeof obj.folderName === 'string' ? obj.folderName.trim().slice(0, 120) : '',
          };
        })
        .filter((c) => c.id.length > 0 && c.name.length > 0);

      if (safeCandidates.length === 0) {
        res.status(400).json({ error: 'Kandidat foto Google Drive tidak valid.' });
        return;
      }

      const data = await runSlidePhotoAutoMatcher({
        brand,
        contentTitle:
          typeof contentTitle === 'string' && contentTitle.trim()
            ? contentTitle.trim().slice(0, 180)
            : brand.brandName,
        isStoryMode: Boolean(isStoryMode),
        slides: safeSlides,
        candidates: safeCandidates,
        language: normalizeLanguage(language),
      });

      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal memasangkan foto Google Drive otomatis ke slide.');
    }
  });

  app.post('/api/agents/text-to-audio', async (req: Request, res: Response) => {
    try {
      const {
        mode,
        text,
        voiceName,
        secondaryVoiceName,
        speakerAName,
        speakerBName,
        dialogueTurns,
        stylePreset,
        customStyleDirection,
        brand,
        language,
      } = req.body ?? {};

      const ALLOWED_VOICES = new Set<VoiceoverVoiceName>([
        'Kore',
        'Zephyr',
        'Puck',
        'Charon',
        'Fenrir',
      ]);
      const ALLOWED_STYLES = new Set<VoiceoverStylePreset>([
        'brand-voice',
        'reels-energetic',
        'warm-educator',
        'luxury-pro',
        'storytelling-casual',
        'podcast-host',
      ]);

      const safeMode: VoiceoverMode = mode === 'dual' ? 'dual' : 'single';
      const safeVoice: VoiceoverVoiceName = ALLOWED_VOICES.has(voiceName) ? voiceName : 'Kore';
      const safeSecondaryVoice: VoiceoverVoiceName = ALLOWED_VOICES.has(secondaryVoiceName)
        ? secondaryVoiceName
        : safeVoice === 'Kore'
          ? 'Puck'
          : 'Kore';
      const safeStyle: VoiceoverStylePreset = ALLOWED_STYLES.has(stylePreset)
        ? stylePreset
        : 'brand-voice';

      let safeText: string | undefined;
      let safeTurns: VoiceoverDialogueTurn[] | undefined;

      if (safeMode === 'dual') {
        if (!Array.isArray(dialogueTurns) || dialogueTurns.length < 2) {
          res.status(400).json({
            error: 'Mode 2 Pembicara memerlukan minimal 2 giliran dialog yang terisi.',
          });
          return;
        }
        safeTurns = dialogueTurns
          .slice(0, 24)
          .map((turn): VoiceoverDialogueTurn | null => {
            if (!turn || typeof turn !== 'object') return null;
            const rec = turn as Record<string, unknown>;
            const t = typeof rec.text === 'string' ? rec.text.trim().slice(0, 600) : '';
            if (!t) return null;
            return {
              speaker: rec.speaker === 'B' ? 'B' : 'A',
              text: t,
            };
          })
          .filter((x): x is VoiceoverDialogueTurn => x !== null);

        if (safeTurns.length < 2) {
          res.status(400).json({
            error: 'Minimal 2 baris dialog harus diisi untuk mode 2 Pembicara.',
          });
          return;
        }
        const totalChars = safeTurns.reduce((sum, t) => sum + t.text.length, 0);
        if (totalChars > 4500) {
          res.status(400).json({
            error: 'Total panjang dialog maksimal 4.500 karakter per sesi audio.',
          });
          return;
        }
      } else {
        if (typeof text !== 'string' || text.trim().length < 3) {
          res.status(400).json({
            error: 'Masukkan teks narasi minimal 3 karakter untuk diubah menjadi audio.',
          });
          return;
        }
        safeText = text.trim().slice(0, 4500);
      }

      const data = await runTextToAudioVoiceover({
        mode: safeMode,
        text: safeText,
        voiceName: safeVoice,
        secondaryVoiceName: safeSecondaryVoice,
        speakerAName:
          typeof speakerAName === 'string' && speakerAName.trim()
            ? speakerAName.trim().slice(0, 28)
            : 'Host',
        speakerBName:
          typeof speakerBName === 'string' && speakerBName.trim()
            ? speakerBName.trim().slice(0, 28)
            : 'Partner',
        dialogueTurns: safeTurns,
        stylePreset: safeStyle,
        customStyleDirection:
          typeof customStyleDirection === 'string' && customStyleDirection.trim()
            ? customStyleDirection.trim().slice(0, 220)
            : undefined,
        brand: isValidBrand(brand) ? brand : undefined,
        language: normalizeLanguage(language),
      });

      res.json({ data, model: data.modelUsed });
    } catch (err) {
      sendAgentError(res, err, 'Gagal menghasilkan audio voiceover dari teks.');
    }
  });

  app.post('/api/agents/analyst-organic', async (req: Request, res: Response) => {
    try {
      const { brand, organicMetrics, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (!organicMetrics || typeof organicMetrics !== 'object') {
        res.status(400).json({ error: 'Data metrik konten organik wajib dikirim.' });
        return;
      }
      const data = await runOrganicContentAnalysis({
        brand,
        organicMetrics,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.analyst });
    } catch (err) {
      sendAgentError(res, err, 'Organic content analysis failed.');
    }
  });

  app.post('/api/agents/analyst', async (req: Request, res: Response) => {
    try {
      const { brand, metrics, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (!metrics || typeof metrics !== 'object') {
        res.status(400).json({ error: 'Campaign metrics payload is required.' });
        return;
      }
      const data = await runCampaignAnalyst({
        brand,
        metrics: metrics as CampaignMetricsInput,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.analyst });
    } catch (err) {
      sendAgentError(res, err, 'Campaign Analyst failed.');
    }
  });

  app.post('/api/agents/revise', async (req: Request, res: Response) => {
    try {
      const { agent, brand, language, previousOutput, feedback, campaignContext } = req.body ?? {};
      if (!VALID_AGENTS.includes(agent as AgentKey)) {
        res.status(400).json({ error: 'Invalid agent identifier.' });
        return;
      }
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof feedback !== 'string' || !feedback.trim()) {
        res.status(400).json({ error: 'Revision feedback instruction is required.' });
        return;
      }
      if (!previousOutput) {
        res.status(400).json({ error: 'Previous output is required for revision.' });
        return;
      }
      const data = await runAgentRevision({
        agent: agent as AgentKey,
        brand,
        language: normalizeLanguage(language),
        previousOutput,
        feedback: feedback.trim(),
        campaignContext: typeof campaignContext === 'string' ? campaignContext : undefined,
      });
      res.json({ data, model: AGENT_MODELS[agent as AgentKey] });
    } catch (err) {
      sendAgentError(res, err, 'Agent revision failed.');
    }
  });

  const sanitizeUploadedImageList = (
    raw: unknown,
    maxCount = 4
  ): Array<{ dataUrl: string; label?: string }> => {
    if (!Array.isArray(raw)) return [];
    const results: Array<{ dataUrl: string; label?: string }> = [];
    for (const item of raw) {
      if (results.length >= maxCount) break;
      const dataUrl =
        typeof item === 'string'
          ? item.trim()
          : item && typeof item === 'object' && typeof (item as { dataUrl?: unknown }).dataUrl === 'string'
            ? ((item as { dataUrl: string }).dataUrl).trim()
            : '';
      const label =
        item && typeof item === 'object' && typeof (item as { label?: unknown }).label === 'string'
          ? ((item as { label: string }).label).trim().slice(0, 80)
          : undefined;
      if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(dataUrl)) {
        continue;
      }
      // Keep individual image payload comfortably bounded (~2.8 MB base64)
      if (dataUrl.length > 3_800_000) continue;
      results.push({ dataUrl, label });
    }
    return results;
  };

  app.post('/api/agents/audit-poster-vp', async (req: Request, res: Response) => {
    try {
      const { brand, posterImages, targetSegment, posterContextNote, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain aktif wajib tersedia sebelum audit poster.' });
        return;
      }

      const validImages = sanitizeUploadedImageList(posterImages, 4);
      if (validImages.length === 0) {
        res.status(400).json({
          error: 'Unggah atau tempel minimal 1 gambar poster/slide (PNG, JPG, atau WebP, maks. 4 gambar).',
        });
        return;
      }

      const allowedSegments = new Set<PosterVisualAuditSegment>([
        'auto',
        'retail',
        'beginner',
        'gift-corporate',
        'b2b-wholesale',
      ]);
      const safeSegment: PosterVisualAuditSegment =
        typeof targetSegment === 'string' && allowedSegments.has(targetSegment as PosterVisualAuditSegment)
          ? (targetSegment as PosterVisualAuditSegment)
          : 'auto';

      const data = await runPosterVisualAudit({
        brand,
        posterImages: validImages,
        targetSegment: safeSegment,
        posterContextNote:
          typeof posterContextNote === 'string' ? posterContextNote.trim().slice(0, 500) : undefined,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
      });
      res.json({ data, model: AGENT_MODELS.analyst });
    } catch (err) {
      sendAgentError(res, err, 'Audit Poster & Visual Value Proposition gagal diproses.');
    }
  });

  app.get('/api/agents/insight-evaluator/providers', (_req: Request, res: Response) => {
    res.json({ data: getInsightEvaluatorProvidersStatus() });
  });

  app.post('/api/agents/insight-evaluator', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        reviewer,
        insightImages,
        spreadsheetSummary,
        manualMetrics,
        scope,
        contextNote,
        language,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain aktif wajib tersedia sebelum evaluasi insight.' });
        return;
      }

      const safeReviewer: InsightEvaluatorProvider =
        reviewer === 'meta-ai' || reviewer === 'claude' ? reviewer : 'gemini';
      const validImages = sanitizeUploadedImageList(insightImages, 4);
      const safeScope: InsightEvaluationScope =
        scope === 'account-dashboard' || scope === 'single-post' ? scope : 'auto';
      const safeContextNote =
        typeof contextNote === 'string' ? contextNote.trim().slice(0, 700) : undefined;
      const safeManualMetrics =
        manualMetrics && typeof manualMetrics === 'object'
          ? (manualMetrics as Partial<OrganicMetricsInput>)
          : undefined;

      const sanitizePostRows = (rows: unknown): OrganicPostMetricRow[] => {
        if (!Array.isArray(rows)) return [];
        return rows.slice(0, 3).map((r) => {
          const obj = (r ?? {}) as Record<string, unknown>;
          return {
            title: typeof obj.title === 'string' ? obj.title.trim().slice(0, 120) : 'Konten',
            postType: typeof obj.postType === 'string' ? obj.postType.trim().slice(0, 40) : 'Post',
            publishedAt:
              typeof obj.publishedAt === 'string' ? obj.publishedAt.trim().slice(0, 32) : '-',
            views: Math.max(0, Math.round(Number(obj.views) || 0)),
            reach: Math.max(0, Math.round(Number(obj.reach) || 0)),
            likes: Math.max(0, Math.round(Number(obj.likes) || 0)),
            comments: Math.max(0, Math.round(Number(obj.comments) || 0)),
            shares: Math.max(0, Math.round(Number(obj.shares) || 0)),
            saves: Math.max(0, Math.round(Number(obj.saves) || 0)),
            follows: Math.max(0, Math.round(Number(obj.follows) || 0)),
          };
        });
      };

      let safeSpreadsheet: OrganicSpreadsheetSummary | undefined;
      if (spreadsheetSummary && typeof spreadsheetSummary === 'object') {
        const rawSheet = spreadsheetSummary as Record<string, unknown>;
        const totalPosts = Math.max(0, Math.min(250, Math.round(Number(rawSheet.totalPosts) || 0)));
        if (totalPosts > 0) {
          safeSpreadsheet = {
            fileName:
              typeof rawSheet.fileName === 'string'
                ? rawSheet.fileName.trim().slice(0, 80)
                : 'meta-insights.csv',
            platformDetected:
              typeof rawSheet.platformDetected === 'string'
                ? rawSheet.platformDetected.trim().slice(0, 60)
                : 'Instagram / Meta Insights',
            dateRangeLabel:
              typeof rawSheet.dateRangeLabel === 'string'
                ? rawSheet.dateRangeLabel.trim().slice(0, 60)
                : `${totalPosts} Konten`,
            totalPosts,
            totalViews: Math.max(0, Math.round(Number(rawSheet.totalViews) || 0)),
            totalReach: Math.max(0, Math.round(Number(rawSheet.totalReach) || 0)),
            totalLikes: Math.max(0, Math.round(Number(rawSheet.totalLikes) || 0)),
            totalComments: Math.max(0, Math.round(Number(rawSheet.totalComments) || 0)),
            totalShares: Math.max(0, Math.round(Number(rawSheet.totalShares) || 0)),
            totalSaves: Math.max(0, Math.round(Number(rawSheet.totalSaves) || 0)),
            totalFollows: Math.max(0, Math.round(Number(rawSheet.totalFollows) || 0)),
            commentRatePct: Math.max(0, Math.min(100, Number(rawSheet.commentRatePct) || 0)),
            saveVsLikeRatio: Math.max(0, Number(rawSheet.saveVsLikeRatio) || 0),
            savesExceedLikes: Boolean(rawSheet.savesExceedLikes),
            reachVsViewsRatioPct: Math.max(
              0,
              Math.min(500, Number(rawSheet.reachVsViewsRatioPct) || 0)
            ),
            zeroCommentPostsCount: Math.max(
              0,
              Math.round(Number(rawSheet.zeroCommentPostsCount) || 0)
            ),
            maxPostsInSingleDay: Math.max(0, Math.round(Number(rawSheet.maxPostsInSingleDay) || 0)),
            longestEmptyGapDays: Math.max(0, Math.round(Number(rawSheet.longestEmptyGapDays) || 0)),
            postingPatternSummary:
              typeof rawSheet.postingPatternSummary === 'string'
                ? rawSheet.postingPatternSummary.trim().slice(0, 200)
                : '',
            topPosts: sanitizePostRows(rawSheet.topPosts),
            bottomPosts: sanitizePostRows(rawSheet.bottomPosts),
          };
        }
      }

      if (
        validImages.length === 0 &&
        !safeSpreadsheet &&
        !safeManualMetrics &&
        (!safeContextNote || safeContextNote.length < 15)
      ) {
        res.status(400).json({
          error:
            'Unggah minimal 1 screenshot Insights, file CSV/Excel Meta Business Suite, atau isi data metrik organik.',
        });
        return;
      }

      const data = await runOrganicInsightEvaluator({
        brand,
        reviewer: safeReviewer,
        insightImages: validImages,
        spreadsheetSummary: safeSpreadsheet,
        manualMetrics: safeManualMetrics,
        scope: safeScope,
        contextNote: safeContextNote,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
      });
      res.json({ data, model: data.reviewerLabel || 'gemini-helium' });
    } catch (err) {
      sendAgentError(res, err, 'Evaluasi Insight Konten Organik gagal diproses.');
    }
  });

  app.post('/api/agents/review-carousel-qc', async (req: Request, res: Response) => {
    try {
      const { brand, slides, aspectRatio, contentTitle, captionText, reviewer, language } =
        req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain aktif wajib tersedia sebelum Review Carousel QC.' });
        return;
      }

      if (!Array.isArray(slides) || slides.length === 0) {
        res.status(400).json({ error: 'Minimal 1 slide carousel wajib dikirim untuk diperiksa.' });
        return;
      }

      const imageRegex = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
      const allowedRoles = new Set<'cover' | 'content' | 'cta'>(['cover', 'content', 'cta']);
      const sanitizedSlides: CarouselQcReviewSlideInput[] = [];
      let totalImageChars = 0;

      for (let i = 0; i < Math.min(slides.length, 10); i += 1) {
        const entry = slides[i];
        if (!entry || typeof entry !== 'object') continue;
        const rawImage = typeof entry.imageDataUrl === 'string' ? entry.imageDataUrl.trim() : '';
        if (!rawImage || rawImage.length > 750_000 || !imageRegex.test(rawImage)) continue;
        totalImageChars += rawImage.length;
        if (totalImageChars > 4_200_000) break;

        const role =
          typeof entry.role === 'string' && allowedRoles.has(entry.role as 'cover' | 'content' | 'cta')
            ? (entry.role as 'cover' | 'content' | 'cta')
            : i === 0
            ? 'cover'
            : i === slides.length - 1
            ? 'cta'
            : 'content';

        sanitizedSlides.push({
          slideNumber:
            typeof entry.slideNumber === 'number' && Number.isFinite(entry.slideNumber)
              ? Math.max(1, Math.min(10, Math.round(entry.slideNumber)))
              : i + 1,
          role,
          photoLayout:
            typeof entry.photoLayout === 'string' ? entry.photoLayout.trim().slice(0, 40) : undefined,
          kicker: typeof entry.kicker === 'string' ? entry.kicker.trim().slice(0, 120) : '',
          headline: typeof entry.headline === 'string' ? entry.headline.trim().slice(0, 280) : '',
          subheadline:
            typeof entry.subheadline === 'string' ? entry.subheadline.trim().slice(0, 280) : undefined,
          body: typeof entry.body === 'string' ? entry.body.trim().slice(0, 750) : '',
          hasPhoto: Boolean(entry.hasPhoto),
          imageDataUrl: rawImage,
        });
      }

      if (sanitizedSlides.length === 0) {
        res.status(400).json({
          error: 'Gagal membaca pratinjau slide carousel. Pastikan slide memiliki gambar yang valid.',
        });
        return;
      }

      const safeReviewer = reviewer === 'meta-ai' ? 'meta-ai' : 'gemini';

      const data = await runCarouselQcReview({
        brand,
        slides: sanitizedSlides,
        aspectRatio: typeof aspectRatio === 'string' ? aspectRatio.trim().slice(0, 16) : '4:5',
        contentTitle:
          typeof contentTitle === 'string' ? contentTitle.trim().slice(0, 180) : undefined,
        captionText:
          typeof captionText === 'string' ? captionText.trim().slice(0, 800) : undefined,
        reviewer: safeReviewer,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
      });

      res.json({ data, model: data.reviewerLabel || AGENT_MODELS.analyst });
    } catch (err) {
      sendAgentError(res, err, 'Review Carousel (Pre-Publish QC) gagal diproses.');
    }
  });

  app.post('/api/agents/audit-brand-consistency', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        periodLabel,
        startDate,
        endDate,
        campaignBrief,
        contentSamples,
        visualImages,
        fieldNotes,
        language,
      } = req.body ?? {};

      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain aktif wajib tersedia sebelum evaluasi berkala.' });
        return;
      }

      const safePeriodLabel =
        typeof periodLabel === 'string' && periodLabel.trim().length > 0
          ? periodLabel.trim().slice(0, 80)
          : 'Evaluasi Bulanan';
      const safeStartDate =
        typeof startDate === 'string' && startDate.trim().length > 0
          ? startDate.trim().slice(0, 20)
          : getWibTodayYmd();
      const safeEndDate =
        typeof endDate === 'string' && endDate.trim().length > 0
          ? endDate.trim().slice(0, 20)
          : safeStartDate;

      const rawSamples = Array.isArray(contentSamples) ? contentSamples : [];
      const sanitizedSamples: BrandConsistencyContentSample[] = [];
      for (const item of rawSamples) {
        if (sanitizedSamples.length >= 25) break;
        if (!item || typeof item !== 'object') continue;
        const row = item as Record<string, unknown>;
        const title = typeof row.title === 'string' ? row.title.trim().slice(0, 180) : '';
        const bodyExcerpt = typeof row.bodyExcerpt === 'string' ? row.bodyExcerpt.trim().slice(0, 420) : '';
        if (!title && !bodyExcerpt) continue;
        sanitizedSamples.push({
          title: title || 'Konten Tanpa Judul',
          channel: typeof row.channel === 'string' ? row.channel.trim().slice(0, 80) : 'Multi-Kanal',
          contentType: typeof row.contentType === 'string' ? row.contentType.trim().slice(0, 100) : 'Konten',
          status: typeof row.status === 'string' ? row.status.trim().slice(0, 40) : 'Draft',
          date: typeof row.date === 'string' ? row.date.trim().slice(0, 30) : '',
          bodyExcerpt,
          hasVisualAsset: Boolean(row.hasVisualAsset),
        });
      }

      const validVisualImages = sanitizeUploadedImageList(visualImages, 6);
      const safeFieldNotes =
        typeof fieldNotes === 'string' ? fieldNotes.trim().slice(0, 1200) : '';

      if (
        sanitizedSamples.length === 0 &&
        validVisualImages.length === 0 &&
        safeFieldNotes.length < 15
      ) {
        res.status(400).json({
          error:
            'Minimal pilih 1 konten pada periode ini, unggah 1 screenshot Grid Feed/Poster, atau tulis catatan evaluasi lapangan minimal 15 karakter.',
        });
        return;
      }

      const safeCampaignBrief =
        campaignBrief && typeof campaignBrief === 'object' && typeof campaignBrief.campaignName === 'string'
          ? {
              campaignName: String(campaignBrief.campaignName).trim().slice(0, 140),
              objective:
                typeof campaignBrief.objective === 'string'
                  ? campaignBrief.objective.trim().slice(0, 220)
                  : undefined,
              corePositioning:
                typeof campaignBrief.corePositioning === 'string'
                  ? campaignBrief.corePositioning.trim().slice(0, 360)
                  : undefined,
              primaryAngle:
                typeof campaignBrief.primaryAngle === 'string'
                  ? campaignBrief.primaryAngle.trim().slice(0, 260)
                  : undefined,
              offerSummary:
                typeof campaignBrief.offerSummary === 'string'
                  ? campaignBrief.offerSummary.trim().slice(0, 260)
                  : undefined,
              doEmphasize: Array.isArray(campaignBrief.doEmphasize)
                ? campaignBrief.doEmphasize
                    .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
                    .map((s: string) => s.trim().slice(0, 160))
                    .slice(0, 6)
                : undefined,
              avoidAngles: Array.isArray(campaignBrief.avoidAngles)
                ? campaignBrief.avoidAngles
                    .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
                    .map((s: string) => s.trim().slice(0, 160))
                    .slice(0, 6)
                : undefined,
            }
          : undefined;

      const data = await runBrandConsistencyAudit({
        brand,
        periodLabel: safePeriodLabel,
        startDate: safeStartDate,
        endDate: safeEndDate,
        campaignBrief: safeCampaignBrief,
        contentSamples: sanitizedSamples,
        visualImages: validVisualImages,
        fieldNotes: safeFieldNotes || undefined,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
      });

      res.json({ data, model: AGENT_MODELS.analyst });
    } catch (err) {
      sendAgentError(res, err, 'Evaluasi berkala Brand Brain & keselarasan campaign gagal diproses.');
    }
  });

  app.post('/api/agents/ingest-url', async (req: Request, res: Response) => {
    try {
      const { brandUrl, competitorUrls, socialSnippet, screenshotImages, brandMode, language } =
        req.body ?? {};
      const rawUrl = typeof brandUrl === 'string' ? brandUrl.trim() : '';
      const validBrandUrl = rawUrl ? sanitizePublicUrl(rawUrl) : null;
      const cleanedSnippet =
        typeof socialSnippet === 'string' ? socialSnippet.trim().slice(0, 6000) : '';
      const validScreenshots = sanitizeUploadedImageList(screenshotImages, 4);
      const normalizedBrandMode =
        brandMode === 'personal'
          ? 'personal'
          : brandMode === 'community'
            ? 'community'
            : 'business';

      if (rawUrl && !validBrandUrl) {
        res.status(400).json({
          error:
            'Masukkan URL website atau media sosial publik yang valid (contoh: https://brandanda.com atau https://instagram.com/brandanda).',
        });
        return;
      }

      if (!validBrandUrl && cleanedSnippet.length < 25 && validScreenshots.length === 0) {
        res.status(400).json({
          error:
            'Masukkan URL website/media sosial publik, unggah 1–4 screenshot website, atau tempel Bio & info produk minimal 25 karakter.',
        });
        return;
      }

      const validCompetitors = Array.isArray(competitorUrls)
        ? Array.from(
            new Set(
              competitorUrls
                .map((u) => sanitizePublicUrl(u))
                .filter((u): u is string => Boolean(u))
            )
          ).slice(0, 8)
        : [];

      const data = await runBrandBrainUrlIngest({
        brandUrl: validBrandUrl ?? undefined,
        competitorUrls: validCompetitors,
        socialSnippet: cleanedSnippet || undefined,
        screenshotImages: validScreenshots.length > 0 ? validScreenshots : undefined,
        brandMode: normalizedBrandMode,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.researcher });
    } catch (err) {
      sendAgentError(res, err, 'URL & Screenshot Visual Audit gagal diproses.');
    }
  });

  app.post('/api/agents/deep-brand-research', async (req: Request, res: Response) => {
    try {
      const { brand, focusArea, rawClientBrief, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({
          error: 'Brand Brain aktif (nama brand & niche industri) wajib diisi sebelum menjalankan Riset Google Mendalam.',
        });
        return;
      }

      const cleanedFocus =
        typeof focusArea === 'string' ? focusArea.trim().slice(0, 300) : undefined;
      const cleanedRawBrief =
        rawClientBrief && typeof rawClientBrief === 'object'
          ? {
              priceAndSize:
                typeof rawClientBrief.priceAndSize === 'string'
                  ? rawClientBrief.priceAndSize.trim().slice(0, 260)
                  : undefined,
              originCity:
                typeof rawClientBrief.originCity === 'string'
                  ? rawClientBrief.originCity.trim().slice(0, 120)
                  : undefined,
              rawStrengths:
                typeof rawClientBrief.rawStrengths === 'string'
                  ? rawClientBrief.rawStrengths.trim().slice(0, 600)
                  : undefined,
            }
          : undefined;

      const data = await runDeepBrandMarketResearch({
        brand,
        focusArea: cleanedFocus || undefined,
        rawClientBrief: cleanedRawBrief,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
      });

      res.json({ data, model: AGENT_MODELS.researcher });
    } catch (err) {
      sendAgentError(res, err, 'Riset Google Mendalam gagal diproses.');
    }
  });

  app.post('/api/agents/ingest-document', async (req: Request, res: Response) => {
    try {
      const {
        pdfDataUrl,
        documentText,
        fileName,
        categoryHint,
        existingBrand,
        brandMode,
        language,
      } = req.body ?? {};

      const cleanFileName =
        typeof fileName === 'string' && fileName.trim()
          ? fileName.trim().slice(0, 140)
          : 'dokumen-brand.pdf';

      const validCategoryHints = new Set([
        'auto',
        'company-profile',
        'brandbook',
        'product-catalog',
        'other',
      ]);
      const normalizedCategoryHint: BrandKnowledgeDocCategory | 'auto' =
        typeof categoryHint === 'string' && validCategoryHints.has(categoryHint)
          ? (categoryHint as BrandKnowledgeDocCategory | 'auto')
          : 'auto';

      const normalizedBrandMode =
        brandMode === 'personal'
          ? 'personal'
          : brandMode === 'community'
            ? 'community'
            : 'business';
      const cleanedText =
        typeof documentText === 'string' ? documentText.trim().slice(0, 25_000) : '';

      let pdfBase64: string | undefined;

      if (typeof pdfDataUrl === 'string' && pdfDataUrl.trim()) {
        const match = pdfDataUrl
          .trim()
          .match(/^data:application\/pdf(?:;[^;,]+)*;base64,([A-Za-z0-9+/=\s]+)$/i);
        if (!match) {
          res.status(400).json({
            error: 'Format file tidak valid. Harap unggah dokumen berformat .pdf yang valid.',
          });
          return;
        }
        const compactBase64 = match[1].replace(/\s+/g, '');
        const decoded = Buffer.from(compactBase64, 'base64');
        const maxPdfBytes = 10 * 1024 * 1024;
        if (decoded.length === 0 || decoded.length > maxPdfBytes) {
          res.status(400).json({
            error: 'Ukuran PDF maksimal 10 MB. Kompres dokumen PDF Anda lalu coba lagi.',
          });
          return;
        }
        if (decoded.length < 5 || decoded.subarray(0, 5).toString('ascii') !== '%PDF-') {
          res.status(400).json({
            error: 'File tidak dikenali sebagai dokumen PDF asli (header %PDF- tidak ditemukan).',
          });
          return;
        }
        pdfBase64 = compactBase64;
      }

      if (!pdfBase64 && cleanedText.length < 40) {
        res.status(400).json({
          error:
            'Unggah file PDF Company Profile/Brandbook atau tempel teks dokumen minimal 40 karakter.',
        });
        return;
      }

      const data = await runBrandDocumentIngest({
        pdfBase64,
        documentText: pdfBase64 ? undefined : cleanedText,
        fileName: cleanFileName,
        categoryHint: normalizedCategoryHint,
        existingBrand: isValidBrand(existingBrand) ? existingBrand : undefined,
        brandMode: normalizedBrandMode,
        language: normalizeLanguage(language),
      });

      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Ekstraksi dokumen PDF / Company Profile gagal diproses.');
    }
  });

  app.post('/api/agents/ads-from-analysis', async (req: Request, res: Response) => {
    try {
      const { brand, metrics, analysis, focusedAbTest, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (!metrics || !analysis) {
        res.status(400).json({ error: 'Metrics and analysis report are required.' });
        return;
      }
      const data = await runAdsFromAnalysis({
        brand,
        metrics: metrics as CampaignMetricsInput,
        analysis: analysis as CampaignAnalysisOutput,
        focusedAbTest: focusedAbTest as AbTestRecommendation | undefined,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.ads });
    } catch (err) {
      sendAgentError(res, err, 'Gagal menghasilkan variasi iklan optimasi dari hasil analisis.');
    }
  });

  app.post('/api/agents/organic-rehooks', async (req: Request, res: Response) => {
    try {
      const { brand, organicMetrics, analysis, focusedAbTest, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (!organicMetrics || !analysis) {
        res.status(400).json({ error: 'Metrik organik dan hasil analisis diperlukan.' });
        return;
      }
      const data = await runOrganicRehooksFromAnalysis({
        brand,
        organicMetrics: organicMetrics as OrganicMetricsInput,
        analysis: analysis as CampaignAnalysisOutput,
        focusedAbTest: focusedAbTest as AbTestRecommendation | undefined,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.copywriter });
    } catch (err) {
      sendAgentError(res, err, 'Gagal menghasilkan 3 variasi script Re-Hook dari hasil analisis organik.');
    }
  });

  app.post('/api/agents/carousel-slides', async (req: Request, res: Response) => {
    try {
      const { brand, itemTitle, itemChannel, itemBody, slideCount, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof itemBody !== 'string' || !itemBody.trim()) {
        res.status(400).json({ error: 'Isi naskah konten diperlukan untuk memecah slide carousel.' });
        return;
      }
      const data = await runCarouselCopyOptimizer({
        brand,
        itemTitle: typeof itemTitle === 'string' ? itemTitle.trim().slice(0, 180) : 'Carousel Post',
        itemChannel: typeof itemChannel === 'string' ? itemChannel.trim().slice(0, 60) : 'Instagram',
        itemBody: itemBody.trim(),
        slideCount: Number(slideCount) || 5,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.copywriter });
    } catch (err) {
      sendAgentError(res, err, 'Gagal mengoptimalkan teks slide carousel dengan AI.');
    }
  });

  app.post('/api/agents/carousel-subtitles', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        itemTitle,
        itemChannel,
        itemBody,
        slides,
        targetSlideIndices,
        mode,
        language,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (!Array.isArray(slides) || slides.length === 0) {
        res.status(400).json({ error: 'Daftar slide carousel diperlukan.' });
        return;
      }
      const normalizedSlides = slides.slice(0, 10).map((s: Record<string, unknown>, idx: number) => ({
        index: idx,
        role: (s?.role === 'cover' || s?.role === 'cta' ? s.role : 'content') as
          | 'cover'
          | 'content'
          | 'cta',
        kicker: typeof s?.kicker === 'string' ? s.kicker.trim().slice(0, 40) : '',
        headline: typeof s?.headline === 'string' ? s.headline.trim().slice(0, 180) : '',
        body: typeof s?.body === 'string' ? s.body.trim().slice(0, 400) : '',
      }));

      const rawIndices: number[] = Array.isArray(targetSlideIndices)
        ? targetSlideIndices.map((n: unknown) => Number(n))
        : normalizedSlides.map((s) => s.index);

      const safeMode = mode === 'practitioner' ? 'practitioner' : 'research';

      const data = await runCarouselSubtitleGenerator({
        brand,
        itemTitle: typeof itemTitle === 'string' ? itemTitle.trim().slice(0, 180) : 'Carousel Post',
        itemChannel: typeof itemChannel === 'string' ? itemChannel.trim().slice(0, 60) : 'Instagram',
        itemBody: typeof itemBody === 'string' ? itemBody.trim() : '',
        slides: normalizedSlides,
        targetSlideIndices: rawIndices,
        mode: safeMode,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.copywriter });
    } catch (err) {
      sendAgentError(res, err, 'Gagal membuat sub judul slide carousel berbasis riset.');
    }
  });

  app.post('/api/agents/instagram-caption', async (req: Request, res: Response) => {
    try {
      const { brand, title, channel, currentBody, isCarousel, language, activeAlgorithmRules } =
        req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof currentBody !== 'string' || !currentBody.trim()) {
        res.status(400).json({ error: 'Isi naskah diperlukan untuk dirapikan menjadi caption Instagram.' });
        return;
      }
      const data = await runInstagramCaptionPolisher({
        brand,
        title: typeof title === 'string' ? title.trim().slice(0, 180) : 'Instagram Post',
        channel: typeof channel === 'string' ? channel.trim().slice(0, 60) : 'Instagram',
        currentBody: currentBody.trim(),
        isCarousel: Boolean(isCarousel),
        language: normalizeLanguage(language),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: AGENT_MODELS.copywriter });
    } catch (err) {
      sendAgentError(res, err, 'Gagal merapikan naskah menjadi caption Instagram.');
    }
  });

  app.post('/api/agents/repurpose', async (req: Request, res: Response) => {
    try {
      const { brand, sourceTitle, sourceChannel, sourceBody, targets, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof sourceBody !== 'string' || !sourceBody.trim()) {
        res.status(400).json({ error: 'Isi naskah sumber wajib ada untuk di-repurpose.' });
        return;
      }
      const data = await runContentRepurposer({
        brand,
        sourceTitle:
          typeof sourceTitle === 'string' && sourceTitle.trim()
            ? sourceTitle.trim().slice(0, 180)
            : 'Konten Sumber',
        sourceChannel:
          typeof sourceChannel === 'string' && sourceChannel.trim()
            ? sourceChannel.trim().slice(0, 60)
            : 'Instagram',
        sourceBody: sourceBody.trim(),
        targets: Array.isArray(targets) ? (targets as RepurposeTargetChannel[]) : [],
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.copywriter });
    } catch (err) {
      sendAgentError(res, err, 'Gagal mengubah konten ke multi-kanal dengan AI.');
    }
  });

  app.post('/api/agents/reels-lead-copy', async (req: Request, res: Response) => {
    try {
      const { brand, title, currentBody, leadCtaKeyword, videoDurationSec, language } =
        req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Konfigurasi Brand Brain diperlukan.' });
        return;
      }
      const cleanTitle = typeof title === 'string' ? title.trim().slice(0, 240) : '';
      const cleanBody = typeof currentBody === 'string' ? currentBody.trim().slice(0, 4000) : '';
      if (!cleanTitle && !cleanBody) {
        res.status(400).json({
          error: 'Judul atau draft caption video diperlukan untuk optimasi AI Reels & TikTok.',
        });
        return;
      }
      const data = await runReelsLeadCopyOptimizer({
        brand,
        title: cleanTitle || 'Konten Video Reels & TikTok',
        currentBody: cleanBody,
        leadCtaKeyword:
          typeof leadCtaKeyword === 'string' ? leadCtaKeyword.trim().slice(0, 40) : undefined,
        videoDurationSec:
          Number.isFinite(Number(videoDurationSec)) && Number(videoDurationSec) > 0
            ? Math.min(3600, Math.round(Number(videoDurationSec)))
            : undefined,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: AGENT_MODELS.copywriter });
    } catch (err) {
      sendAgentError(res, err, 'Gagal mengoptimalkan caption Reels & TikTok dengan AI.');
    }
  });

  app.post('/api/agents/recommend-drive-photos', async (req: Request, res: Response) => {
    try {
      const { brandName, contentContext, candidates, targetCount, language } = req.body ?? {};
      if (typeof brandName !== 'string' || !brandName.trim()) {
        res.status(400).json({ error: 'Nama brand diperlukan untuk rekomendasi foto AI.' });
        return;
      }
      if (!contentContext || typeof contentContext !== 'object') {
        res.status(400).json({ error: 'Konteks konten diperlukan untuk memilih foto terbaik.' });
        return;
      }
      const rawCandidates = Array.isArray(candidates) ? candidates : [];
      const cleanCandidates: DrivePhotoCandidate[] = rawCandidates
        .filter(
          (c): c is Record<string, unknown> =>
            Boolean(c) &&
            typeof c === 'object' &&
            typeof (c as Record<string, unknown>).id === 'string' &&
            typeof (c as Record<string, unknown>).name === 'string'
        )
        .slice(0, 80)
        .map((c) => ({
          id: String(c.id).trim().slice(0, 128),
          name: String(c.name).trim().slice(0, 160),
          folderName:
            typeof c.folderName === 'string' && c.folderName.trim()
              ? c.folderName.trim().slice(0, 100)
              : 'Google Drive',
          modifiedTime: typeof c.modifiedTime === 'string' ? c.modifiedTime.slice(0, 40) : undefined,
        }))
        .filter((c) => c.id.length > 0 && c.name.length > 0);

      if (cleanCandidates.length === 0) {
        res.status(400).json({
          error: 'Belum ada foto di folder Google Drive yang dapat dianalisis oleh AI.',
        });
        return;
      }

      const ctx = contentContext as Record<string, unknown>;
      const data = await runDrivePhotoRecommender({
        brandName: brandName.trim().slice(0, 100),
        contentContext: {
          title:
            typeof ctx.title === 'string' && ctx.title.trim()
              ? ctx.title.trim().slice(0, 200)
              : 'Konten Media Sosial',
          channel:
            typeof ctx.channel === 'string' && ctx.channel.trim()
              ? ctx.channel.trim().slice(0, 60)
              : 'Instagram',
          contentType:
            typeof ctx.contentType === 'string' && ctx.contentType.trim()
              ? ctx.contentType.trim().slice(0, 80)
              : 'Post',
          body: typeof ctx.body === 'string' ? ctx.body.trim().slice(0, 2400) : '',
          slideHeadlines: Array.isArray(ctx.slideHeadlines)
            ? ctx.slideHeadlines
                .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
                .map((h) => h.trim().slice(0, 120))
                .slice(0, 8)
            : undefined,
        },
        candidates: cleanCandidates,
        targetCount: Number(targetCount) || 4,
        language: normalizeLanguage(language),
      });

      res.json({ data, model: AGENT_MODELS.copywriter });
    } catch (err) {
      sendAgentError(res, err, 'Gagal meminta rekomendasi foto Google Drive dari AI.');
    }
  });

  app.post('/api/agents/guardrail', async (req: Request, res: Response) => {
    try {
      const { brand, title, channel, body, language, activeAlgorithmRules } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof body !== 'string' || !body.trim()) {
        res.status(400).json({ error: 'Content body is required for guardrail check.' });
        return;
      }
      const data = await runGuardrailAudit({
        brand,
        title: typeof title === 'string' ? title : 'Marketing Asset',
        channel: typeof channel === 'string' ? channel : 'Social Media',
        body: body.trim(),
        language: normalizeLanguage(language),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: AGENT_MODELS.analyst });
    } catch (err) {
      sendAgentError(res, err, 'Guardrail audit failed.');
    }
  });

  app.post('/api/agents/calendar', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        monthTheme,
        startDate,
        totalSlots,
        channels,
        campaignContext,
        referenceUrls,
        includeDataComparison,
        evidenceAngle,
        marketRegion,
        language,
        activeAlgorithmRules,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Brand Brain configuration is required.' });
        return;
      }
      if (typeof monthTheme !== 'string' || !monthTheme.trim()) {
        res.status(400).json({ error: 'Tema atau fokus konten bulanan wajib diisi.' });
        return;
      }
      const safeChannels = Array.isArray(channels)
        ? channels.filter((c): c is string => typeof c === 'string' && c.trim().length > 0).slice(0, 6)
        : ['Instagram', 'TikTok', 'Email'];

      const data = await runContentCalendarGenerator({
        brand,
        monthTheme: monthTheme.trim(),
        startDate: typeof startDate === 'string' ? startDate : getWibTodayYmd(),
        totalSlots: Number(totalSlots) || 15,
        channels: safeChannels,
        campaignContext: typeof campaignContext === 'string' ? campaignContext : undefined,
        referenceUrls: sanitizeContentReferenceUrls(referenceUrls),
        includeDataComparison: Boolean(includeDataComparison),
        evidenceAngle: normalizeContentEvidenceAngle(evidenceAngle),
        marketRegion:
          typeof marketRegion === 'string' && marketRegion.trim()
            ? marketRegion.trim().slice(0, 80)
            : undefined,
        language: normalizeLanguage(language),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: AGENT_MODELS.copywriter });
    } catch (err) {
      sendAgentError(res, err, 'Gagal membuat Kalender Konten 30 Hari.');
    }
  });

  app.post('/api/agents/visual-extract', async (req: Request, res: Response) => {
    try {
      const { images, brandName, language } = req.body ?? {};
      if (!Array.isArray(images) || images.length === 0) {
        res.status(400).json({
          error: 'Unggah minimal 1 screenshot feed IG atau contoh poster (maksimal 3 gambar).',
        });
        return;
      }

      const parsedImages: Array<{ mimeType: string; base64Data: string }> = [];
      let totalBytes = 0;

      for (const rawDataUrl of images.slice(0, 3)) {
        if (typeof rawDataUrl !== 'string') continue;
        const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
          rawDataUrl.trim()
        );
        if (!match) {
          res.status(400).json({
            error: 'Format gambar referensi harus PNG, JPG, atau WebP.',
          });
          return;
        }
        const cleanedBase64 = match[2].replace(/\s+/g, '');
        const buffer = Buffer.from(cleanedBase64, 'base64');
        if (buffer.length === 0 || buffer.length > 3.5 * 1024 * 1024) {
          res.status(400).json({
            error: 'Ukuran setiap gambar referensi maksimal 3.5 MB.',
          });
          return;
        }
        totalBytes += buffer.length;
        if (totalBytes > 6 * 1024 * 1024) {
          res.status(400).json({
            error: 'Total ukuran gambar referensi melebihi 6 MB.',
          });
          return;
        }
        const detected = detectImageFormatFromMagicBytes(buffer);
        if (!detected) {
          res.status(400).json({
            error: 'File gambar tidak valid (header PNG/JPEG/WebP tidak cocok).',
          });
          return;
        }
        parsedImages.push({
          mimeType: detected.mimeType,
          base64Data: cleanedBase64,
        });
      }

      if (parsedImages.length === 0) {
        res.status(400).json({ error: 'Tidak ada gambar valid yang dapat dianalisis.' });
        return;
      }

      const data = await runVisualIdentityExtractFromImages({
        images: parsedImages,
        brandName: typeof brandName === 'string' ? brandName.trim().slice(0, 120) : undefined,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal mengekstrak Visual Identity dari gambar referensi.');
    }
  });

  app.post('/api/agents/visual-recommend', async (req: Request, res: Response) => {
    try {
      const { brand, stylePreference, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Isi Nama Brand di Bagian 01 terlebih dahulu.' });
        return;
      }
      const data = await runVisualIdentityRecommendations({
        brand,
        stylePreference:
          typeof stylePreference === 'string' ? stylePreference.trim().slice(0, 300) : undefined,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal menghasilkan rekomendasi Visual Identity AI.');
    }
  });

  app.post('/api/agents/photo-prompts', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        headline,
        subcopy,
        itemBody,
        contentTitle,
        channel,
        aspectRatio,
        mode,
        layoutContext,
        slideRole,
        slideIndex,
        slideTotal,
        customDirection,
        characterAsset,
        language,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Profil Brand Brain aktif diperlukan.' });
        return;
      }
      const safeHeadline =
        typeof headline === 'string' && headline.trim()
          ? headline.trim().slice(0, 200)
          : brand.brandName;
      const safeRatio: ImageAspectRatio =
        aspectRatio === '1:1' ||
        aspectRatio === '4:5' ||
        aspectRatio === '9:16' ||
        aspectRatio === '16:9'
          ? aspectRatio
          : '4:5';
      const safeMode: PhotoPromptMode =
        mode === 'product-staging' ||
        mode === 'editorial-lifestyle' ||
        mode === 'flatlay-minimal' ||
        mode === 'documentary-nusantara'
          ? mode
          : 'poster-background';
      const safeSlideRole: 'cover' | 'content' | 'cta' | 'single' | undefined =
        slideRole === 'cover' ||
        slideRole === 'content' ||
        slideRole === 'cta' ||
        slideRole === 'single'
          ? slideRole
          : undefined;
      const safeSlideIndex =
        typeof slideIndex === 'number' && Number.isFinite(slideIndex) && slideIndex >= 0
          ? Math.min(20, Math.floor(slideIndex))
          : undefined;
      const safeSlideTotal =
        typeof slideTotal === 'number' && Number.isFinite(slideTotal) && slideTotal >= 1
          ? Math.min(20, Math.floor(slideTotal))
          : undefined;

      const data = await runPhotoPromptDirector({
        brand,
        headline: safeHeadline,
        subcopy: typeof subcopy === 'string' ? subcopy.trim().slice(0, 420) : undefined,
        itemBody: typeof itemBody === 'string' ? itemBody.trim().slice(0, 1500) : undefined,
        contentTitle:
          typeof contentTitle === 'string' && contentTitle.trim()
            ? contentTitle.trim().slice(0, 180)
            : undefined,
        channel: typeof channel === 'string' && channel.trim() ? channel.trim().slice(0, 60) : 'Instagram',
        aspectRatio: safeRatio,
        mode: safeMode,
        layoutContext:
          typeof layoutContext === 'string' ? layoutContext.trim().slice(0, 40) : undefined,
        slideRole: safeSlideRole,
        slideIndex: safeSlideIndex,
        slideTotal: safeSlideTotal,
        customDirection:
          typeof customDirection === 'string' ? customDirection.trim().slice(0, 360) : undefined,
        characterAsset: sanitizeCharacterAsset(characterAsset),
        language: normalizeLanguage(language),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal meracik prompt foto poster AI.');
    }
  });

  app.post('/api/agents/photo-to-video-prompts', async (req: Request, res: Response) => {
    try {
      const {
        imageDataUrl,
        brand,
        aspectRatio,
        style,
        customDirection,
        contextNote,
        characterAsset,
        language,
      } = req.body ?? {};
      if (typeof imageDataUrl !== 'string' || !imageDataUrl.trim()) {
        res.status(400).json({ error: 'Unggah 1 foto terlebih dahulu untuk dianalisis.' });
        return;
      }

      const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
        imageDataUrl.trim()
      );
      if (!match) {
        res.status(400).json({
          error: 'Format foto tidak didukung. Gunakan PNG, JPEG, atau WebP.',
        });
        return;
      }

      const compactBase64 = match[2].replace(/\s+/g, '');
      const buffer = Buffer.from(compactBase64, 'base64');
      const maxPhotoBytes = 2.5 * 1024 * 1024; // Keep well below Vercel 4.5 MB limit
      if (buffer.length === 0 || buffer.length > maxPhotoBytes) {
        res.status(400).json({
          error: 'Ukuran foto setelah kompresi maksimal 2.5 MB.',
        });
        return;
      }

      const detected = detectImageFormatFromMagicBytes(buffer);
      if (!detected) {
        res.status(400).json({
          error: 'File gambar tidak valid (header PNG/JPEG/WebP tidak dikenali).',
        });
        return;
      }

      const safeRatio: PhotoToVideoAspectRatio =
        aspectRatio === '16:9' || aspectRatio === '1:1' ? aspectRatio : '9:16';
      const safeStyle: PhotoToVideoStyle =
        style === 'product-commercial' ||
        style === 'lifestyle-alive' ||
        style === 'motion-animation'
          ? style
          : 'cinematic-camera';

      const data = await runPhotoToVideoPromptDirector({
        image: {
          mimeType: detected.mimeType,
          base64Data: compactBase64,
        },
        brand: isValidBrand(brand) ? brand : undefined,
        aspectRatio: safeRatio,
        style: safeStyle,
        customDirection:
          typeof customDirection === 'string' && customDirection.trim()
            ? customDirection.trim().slice(0, 320)
            : undefined,
        contextNote:
          typeof contextNote === 'string' && contextNote.trim()
            ? contextNote.trim().slice(0, 320)
            : undefined,
        characterAsset: sanitizeCharacterAsset(characterAsset),
        language: normalizeLanguage(language),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal menganalisis foto menjadi prompt video Google Flow.');
    }
  });

  app.post('/api/agents/character-dna', async (req: Request, res: Response) => {
    try {
      const { images, characterName, roleLabel, brand, language } = req.body ?? {};
      if (typeof characterName !== 'string' || !characterName.trim()) {
        res.status(400).json({ error: 'Masukkan nama karakter terlebih dahulu.' });
        return;
      }
      if (!Array.isArray(images) || images.length === 0 || images.length > 3) {
        res.status(400).json({ error: 'Unggah 1 sampai 3 foto wajah karakter untuk dianalisis.' });
        return;
      }

      const parsedImages: Array<{ mimeType: string; base64Data: string }> = [];
      const maxPerImageBytes = 1.5 * 1024 * 1024;
      for (const rawImg of images) {
        if (typeof rawImg !== 'string' || !rawImg.trim()) {
          res.status(400).json({ error: 'Salah satu foto referensi tidak valid.' });
          return;
        }
        const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
          rawImg.trim()
        );
        if (!match) {
          res.status(400).json({
            error: 'Format foto tidak didukung. Gunakan PNG, JPEG, atau WebP.',
          });
          return;
        }
        const compactBase64 = match[2].replace(/\s+/g, '');
        const buffer = Buffer.from(compactBase64, 'base64');
        if (buffer.length === 0 || buffer.length > maxPerImageBytes) {
          res.status(400).json({
            error: 'Ukuran setiap foto setelah kompresi maksimal 1.5 MB.',
          });
          return;
        }
        const detected = detectImageFormatFromMagicBytes(buffer);
        if (!detected) {
          res.status(400).json({
            error: 'File gambar tidak valid (header PNG/JPEG/WebP tidak dikenali).',
          });
          return;
        }
        parsedImages.push({
          mimeType: detected.mimeType,
          base64Data: compactBase64,
        });
      }

      const data = await runCharacterDnaExtract({
        images: parsedImages,
        characterName: characterName.trim().slice(0, 80),
        roleLabel: typeof roleLabel === 'string' ? roleLabel.trim().slice(0, 80) : undefined,
        brand: isValidBrand(brand) ? brand : undefined,
        language: normalizeLanguage(language),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal mengekstrak Character DNA dari foto referensi.');
    }
  });

  const QSTASH_MESSAGE_ID_RE = /^[a-zA-Z0-9_\-]{6,128}$/;

  function resolveQStashConfig(): {
    configured: boolean;
    token: string;
    baseUrl: string;
    maxDelayDays: number;
  } {
    const token = process.env.QSTASH_TOKEN?.trim() || '';
    const rawUrl = process.env.QSTASH_URL?.trim() || 'https://qstash.upstash.io';
    let baseUrl = 'https://qstash.upstash.io';
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:') {
        baseUrl = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
      }
    } catch {
      baseUrl = 'https://qstash.upstash.io';
    }
    const rawDays = Number(process.env.QSTASH_MAX_DELAY_DAYS);
    const maxDelayDays =
      Number.isFinite(rawDays) && rawDays >= 1 && rawDays <= 365 ? Math.floor(rawDays) : 7;

    return {
      configured: token.length > 0,
      token,
      baseUrl,
      maxDelayDays,
    };
  }

  function buildOutboundWebhookPayload(params: {
    req: Request;
    provider: unknown;
    brandName: unknown;
    accountTag: unknown;
    itemList: unknown[];
    isTest: boolean;
    sentAt: string;
    eventOverride?: string;
  }) {
    const { req, provider, brandName, accountTag, itemList, isTest, sentAt, eventOverride } =
      params;
    const safeProvider =
      provider === 'make' || provider === 'n8n' || provider === 'zapier' || provider === 'custom'
        ? provider
        : 'custom';
    const publicBaseUrl = getPublicBaseUrl(req);
    const safeBrandName =
      typeof brandName === 'string' && brandName.trim()
        ? brandName.trim().slice(0, 120)
        : 'Marketeam Brand';
    const safeAccountTag =
      typeof accountTag === 'string' ? accountTag.trim().slice(0, 120) : '';

    return {
      event: eventOverride || (isTest ? 'marketeam.webhook.test' : 'marketeam.content.publish'),
      source: 'Marketeam',
      provider: safeProvider,
      sentAt,
      brandName: safeBrandName,
      accountTag: safeAccountTag,
      itemCount: itemList.length,
      items: itemList.map((raw) => {
        const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
        const itemBrandName =
          typeof item.brandName === 'string' && item.brandName.trim()
            ? item.brandName.trim().slice(0, 120)
            : safeBrandName;
        const rawChannel = typeof item.channel === 'string' ? item.channel.trim() : '';
        const normalizedChannel =
          /\binstagram\b|^ig\b/i.test(rawChannel) ? 'Instagram' : rawChannel;
        return {
          id: typeof item.id === 'string' ? item.id : '',
          brandName: itemBrandName,
          accountTag: safeAccountTag,
          title: typeof item.title === 'string' ? item.title : '',
          channel: normalizedChannel,
          channelLabel: rawChannel,
          contentType: typeof item.contentType === 'string' ? item.contentType : '',
          status: typeof item.status === 'string' ? item.status : 'Scheduled',
          scheduledFor: typeof item.scheduledFor === 'string' ? item.scheduledFor : '',
          ...(() => {
            const rawDate = typeof item.scheduledFor === 'string' ? item.scheduledFor.trim() : '';
            const dateMatch = /(?:^|\D)(\d{4}-\d{2}-\d{2})(?=$|\D)/.exec(rawDate);
            const dateYmd = dateMatch ? dateMatch[1] : '';
            const embeddedTimeMatch = /[T\s](\d{1,2}:\d{2})/.exec(rawDate);
            const rawTime =
              (typeof item.scheduledTime === 'string' && item.scheduledTime.trim()) ||
              (embeddedTimeMatch ? embeddedTimeMatch[1] : '');
            const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(rawTime);
            const timeWib = timeMatch
              ? `${String(Math.max(0, Math.min(23, Number(timeMatch[1])))).padStart(2, '0')}:${String(Math.max(0, Math.min(59, Number(timeMatch[2])))).padStart(2, '0')}`
              : '09:00';
            const isoWib = dateYmd ? `${dateYmd}T${timeWib}:00+07:00` : '';
            const parsedMs = isoWib ? Date.parse(isoWib) : Number.NaN;
            const unixSeconds = Number.isNaN(parsedMs) ? 0 : Math.floor(parsedMs / 1000);
            return {
              scheduledTime: dateYmd ? timeWib : '',
              scheduledDateWib: dateYmd,
              scheduledTimeWib: dateYmd ? timeWib : '',
              scheduledAtIso: Number.isNaN(parsedMs) ? '' : isoWib,
              scheduledAtUnix: unixSeconds,
              autoPublishEnabled: Boolean(item.autoPublishEnabled),
            };
          })(),
          body: typeof item.body === 'string' ? item.body : '',
          metadataSummary: typeof item.metadataSummary === 'string' ? item.metadataSummary : '',
          ...(() => {
            const sanitizedCarouselUrls = Array.isArray(item.carouselImageUrls)
              ? item.carouselImageUrls
                  .map((u) => sanitizeWebhookImageUrl(u, publicBaseUrl))
                  .filter(Boolean)
                  .slice(0, 10)
              : undefined;
            const sanitizedImageUrl =
              sanitizeWebhookImageUrl(item.imageUrl, publicBaseUrl) ||
              (sanitizedCarouselUrls && sanitizedCarouselUrls.length > 0
                ? sanitizedCarouselUrls[0]
                : '');
            const sanitizedVideoUrl = sanitizeWebhookVideoUrl(item.videoUrl);
            const explicitMediaType =
              item.mediaType === 'video' ||
              item.mediaType === 'carousel' ||
              item.mediaType === 'image'
                ? item.mediaType
                : '';
            const inferredMediaType = sanitizedVideoUrl
              ? 'video'
              : explicitMediaType
                ? explicitMediaType
                : sanitizedCarouselUrls && sanitizedCarouselUrls.length > 1
                  ? 'carousel'
                  : 'image';
            const rawDuration = Number(item.videoDurationSec);
            const videoDurationSec =
              Number.isFinite(rawDuration) && rawDuration > 0
                ? Math.min(3600, Math.round(rawDuration))
                : 0;
            const leadCtaKeyword =
              typeof item.leadCtaKeyword === 'string'
                ? item.leadCtaKeyword.trim().slice(0, 80)
                : '';
            const isVideoItem = inferredMediaType === 'video' && Boolean(sanitizedVideoUrl);
            const rawTargets = Array.isArray(item.publishTargets)
              ? (item.publishTargets.filter(
                  (t): t is VideoPublishTarget => t === 'instagram_reels' || t === 'tiktok'
                ) as VideoPublishTarget[])
              : undefined;
            const vReq = req as VerifiedSubscriptionRequest;
            const canTikTok = canAccessSaasFeature(
              vReq.verifiedPlanId ?? 'trial',
              'tiktok_auto_publish',
              { isSuperAdmin: Boolean(vReq.isVerifiedSuperAdmin) }
            );
            const resolvedTargets: VideoPublishTarget[] = isVideoItem
              ? resolveVideoPublishTargets({
                  publishTargets: rawTargets,
                  channel: typeof item.channel === 'string' ? item.channel : '',
                })
              : [];
            const publishTargets: VideoPublishTarget[] = canTikTok
              ? resolvedTargets
              : resolvedTargets.filter((t) => t !== 'tiktok');
            const bodyText = typeof item.body === 'string' ? item.body.trim() : '';
            const customTikTokCaption =
              typeof item.tiktokCaption === 'string' ? item.tiktokCaption.trim().slice(0, 2200) : '';
            const tiktokCaption = canTikTok ? customTikTokCaption || bodyText.slice(0, 2200) : '';

            const isCarouselItem =
              !isVideoItem &&
              Array.isArray(sanitizedCarouselUrls) &&
              sanitizedCarouselUrls.length > 1;
            const carouselAttachments = Array.isArray(sanitizedCarouselUrls)
              ? sanitizedCarouselUrls.map((url) => ({
                  media_type: 'IMAGE' as const,
                  image_url: url,
                }))
              : [];

            return {
              mediaType: inferredMediaType,
              isVideo: isVideoItem,
              isCarousel: isCarouselItem,
              carouselSlideCount: Array.isArray(sanitizedCarouselUrls)
                ? sanitizedCarouselUrls.length
                : 0,
              videoUrl: sanitizedVideoUrl,
              coverImageUrl: sanitizedImageUrl,
              videoDurationSec,
              leadCtaKeyword,
              publishTargets,
              publishToInstagramReels: isVideoItem && publishTargets.includes('instagram_reels'),
              publishToTikTok: canTikTok && isVideoItem && publishTargets.includes('tiktok'),
              tiktokCaption,
              imageUrl: sanitizedImageUrl,
              carouselImageUrls: sanitizedCarouselUrls,
              carouselAttachments,
            };
          })(),
          imageAspectRatio:
            typeof item.imageAspectRatio === 'string' && VALID_ASPECT_RATIOS.has(item.imageAspectRatio)
              ? item.imageAspectRatio
              : '',
          ...(() => {
            const rawTags = Array.isArray(item.instagramUserTags)
              ? item.instagramUserTags
              : Array.isArray(item.userTags)
                ? item.userTags
                : [];
            const seenTags = new Set<string>();
            const userTags: Array<{ username: string; x: number; y: number }> = [];
            for (const entry of rawTags) {
              if (!entry || typeof entry !== 'object') continue;
              const rec = entry as Record<string, unknown>;
              const username = String(rec.username ?? '')
                .trim()
                .replace(/^@+/, '')
                .replace(/[^a-zA-Z0-9._]/g, '')
                .slice(0, 30);
              if (!username) continue;
              const key = username.toLowerCase();
              if (seenTags.has(key)) continue;
              seenTags.add(key);
              const x = Math.round(Math.max(0.05, Math.min(0.95, Number(rec.x) || 0.5)) * 100) / 100;
              const y = Math.round(Math.max(0.05, Math.min(0.95, Number(rec.y) || 0.5)) * 100) / 100;
              userTags.push({ username, x, y });
              if (userTags.length >= 20) break;
            }

            const rawCollabs = Array.isArray(item.instagramCollaborators)
              ? item.instagramCollaborators
              : Array.isArray(item.collaborators)
                ? item.collaborators
                : [];
            const seenCollabs = new Set<string>();
            const collaborators: string[] = [];
            for (const rawHandle of rawCollabs) {
              const handle = String(rawHandle ?? '')
                .trim()
                .replace(/^@+/, '')
                .replace(/[^a-zA-Z0-9._]/g, '')
                .slice(0, 30);
              if (!handle) continue;
              const key = handle.toLowerCase();
              if (seenCollabs.has(key)) continue;
              seenCollabs.add(key);
              collaborators.push(handle);
              if (collaborators.length >= 3) break;
            }

            return {
              userTags,
              userTagsJson: userTags.length > 0 ? JSON.stringify(userTags) : '',
              userTagUsernames: userTags.map((t) => t.username).join(','),
              collaborators,
              collaboratorsJson: collaborators.length > 0 ? JSON.stringify(collaborators) : '',
              hasCollaborators: collaborators.length > 0,
            };
          })(),
        };
      }),
    };
  }

  async function cancelQStashMessage(
    qstash: { token: string; baseUrl: string },
    messageId: string
  ): Promise<{ ok: boolean; statusCode: number }> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8_000);
    try {
      const resp = await fetch(
        `${qstash.baseUrl}/v2/messages/${encodeURIComponent(messageId)}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${qstash.token}`,
          },
          redirect: 'error',
          signal: controller.signal,
        }
      );
      return {
        ok: resp.ok || resp.status === 404,
        statusCode: resp.status,
      };
    } catch {
      return { ok: false, statusCode: 0 };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  app.get('/api/webhook/schedule-mode', (_req: Request, res: Response) => {
    const qstash = resolveQStashConfig();
    res.json({
      data: {
        configured: qstash.configured,
        provider: qstash.configured ? 'qstash' : 'browser',
        maxDelayDays: qstash.maxDelayDays,
      },
    });
  });

  app.post('/api/webhook/schedule', async (req: Request, res: Response) => {
    try {
      const qstash = resolveQStashConfig();
      if (!qstash.configured) {
        res.status(503).json({
          error:
            'Cloud Auto-Publish 24/7 (Upstash QStash) belum dikonfigurasi di server. Tambahkan QSTASH_TOKEN di Environment Variables Vercel.',
          code: 'QSTASH_NOT_CONFIGURED',
          configured: false,
          maxDelayDays: qstash.maxDelayDays,
        });
        return;
      }

      const {
        webhookUrl,
        provider,
        authHeader,
        authToken,
        brandName,
        accountTag,
        items,
        scheduledAtIso,
        previousMessageId,
      } = req.body ?? {};

      const validated = await validateOutboundWebhookUrl(webhookUrl);
      if ('error' in validated) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const itemList = Array.isArray(items) ? items.slice(0, 1) : [];
      if (itemList.length === 0) {
        res.status(400).json({ error: 'Item konten wajib dikirim untuk penjadwalan Cloud.' });
        return;
      }

      const parsedMs =
        typeof scheduledAtIso === 'string' && scheduledAtIso.trim()
          ? Date.parse(scheduledAtIso.trim())
          : Number.NaN;
      if (!Number.isFinite(parsedMs)) {
        res.status(400).json({ error: 'Format waktu jadwal tidak valid.' });
        return;
      }

      const nowSec = Math.floor(Date.now() / 1000);
      const scheduledUnix = Math.floor(parsedMs / 1000);
      const maxWindowSec = qstash.maxDelayDays * 86_400;

      if (scheduledUnix <= nowSec + 25) {
        res.status(400).json({
          error: 'Waktu jadwal Cloud minimal 1 menit ke depan dari waktu sekarang.',
          code: 'SCHEDULE_TOO_SOON',
        });
        return;
      }

      if (scheduledUnix > nowSec + maxWindowSec) {
        res.status(400).json({
          error: `Upstash QStash gratis mendukung jadwal maksimal ${qstash.maxDelayDays} hari ke depan. Gunakan Mode Browser atau sinkronkan ulang mendekati H-${qstash.maxDelayDays}.`,
          code: 'SCHEDULE_EXCEEDS_MAX_DELAY',
          maxDelayDays: qstash.maxDelayDays,
        });
        return;
      }

      // Cancel previous pending QStash message first so rescheduling never double-posts
      if (
        typeof previousMessageId === 'string' &&
        QSTASH_MESSAGE_ID_RE.test(previousMessageId.trim())
      ) {
        await cancelQStashMessage(qstash, previousMessageId.trim());
      }

      const scheduledIsoUtc = new Date(scheduledUnix * 1000).toISOString();
      const outboundPayload = buildOutboundWebhookPayload({
        req,
        provider,
        brandName,
        accountTag,
        itemList,
        isTest: false,
        sentAt: scheduledIsoUtc,
        eventOverride: 'marketeam.content.publish',
      });

      const qstashHeaders: Record<string, string> = {
        Authorization: `Bearer ${qstash.token}`,
        'Content-Type': 'application/json',
        'Upstash-Not-Before': String(scheduledUnix),
        'Upstash-Retries': '3',
        'Upstash-Forward-User-Agent': 'Marketeam-AI-Cloud-Scheduler/1.0',
      };

      if (
        typeof authHeader === 'string' &&
        ALLOWED_WEBHOOK_AUTH_HEADERS.has(authHeader) &&
        typeof authToken === 'string' &&
        authToken.trim().length > 0
      ) {
        const sanitizedToken = authToken.replace(/[\r\n]/g, '').trim().slice(0, 512);
        const headerValue =
          authHeader === 'Authorization' && !/^bearer\s+/i.test(sanitizedToken)
            ? `Bearer ${sanitizedToken}`
            : sanitizedToken;
        qstashHeaders[`Upstash-Forward-${authHeader}`] = headerValue;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000);
      try {
        const qstashEndpoint = `${qstash.baseUrl}/v2/publish/${validated.url}`;
        const upstream = await fetch(qstashEndpoint, {
          method: 'POST',
          headers: qstashHeaders,
          body: JSON.stringify(outboundPayload),
          redirect: 'error',
          signal: controller.signal,
        });

        const rawText = await upstream.text().catch(() => '');
        let parsedJson: { messageId?: unknown; error?: unknown } = {};
        try {
          parsedJson = rawText ? (JSON.parse(rawText) as { messageId?: unknown; error?: unknown }) : {};
        } catch {
          parsedJson = {};
        }

        if (!upstream.ok || typeof parsedJson.messageId !== 'string' || !parsedJson.messageId.trim()) {
          const reason =
            typeof parsedJson.error === 'string' && parsedJson.error.trim()
              ? parsedJson.error.trim().slice(0, 240)
              : rawText.trim().slice(0, 240) || upstream.statusText || 'Error';
          const firstScheduleItem = itemList[0] as Record<string, unknown> | undefined;
          const scheduleTitle =
            typeof firstScheduleItem?.title === 'string' ? firstScheduleItem.title.slice(0, 120) : 'Konten';
          void sendServerTelegramAlert(
            `[MARKETEAM ALERT] Gagal mendaftarkan jadwal Cloud QStash\nBrand: ${String(brandName || 'Brand')}\nKonten: ${scheduleTitle}\nTarget: ${scheduledIsoUtc}\nStatus: ${upstream.status} (${reason})`
          );
          res.status(502).json({
            error: `Gagal mendaftarkan jadwal ke Upstash QStash (${upstream.status}): ${reason}`,
          });
          return;
        }

        res.json({
          data: {
            messageId: parsedJson.messageId.trim(),
            scheduledAtIso: scheduledIsoUtc,
            scheduledUnix,
            urlHost: validated.host,
            provider: 'qstash',
            maxDelayDays: qstash.maxDelayDays,
          },
        });
      } catch (fetchErr) {
        const isAbort = fetchErr instanceof Error && fetchErr.name === 'AbortError';
        const firstScheduleItem = itemList[0] as Record<string, unknown> | undefined;
        const scheduleTitle =
          typeof firstScheduleItem?.title === 'string' ? firstScheduleItem.title.slice(0, 120) : 'Konten';
        void sendServerTelegramAlert(
          `[MARKETEAM ALERT] Koneksi Cloud QStash gagal\nBrand: ${String(brandName || 'Brand')}\nKonten: ${scheduleTitle}\nAlasan: ${isAbort ? 'Timeout 10 detik' : 'Gagal menghubungi server QStash'}`
        );
        res.status(502).json({
          error: isAbort
            ? 'Koneksi ke Upstash QStash melewati batas waktu (10 detik).'
            : 'Gagal menghubungi server Upstash QStash. Pastikan QSTASH_TOKEN dan QSTASH_URL sudah benar.',
        });
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Penjadwalan Cloud gagal diproses.',
      });
    }
  });

  app.post('/api/webhook/schedule-cancel', async (req: Request, res: Response) => {
    try {
      const { messageId } = req.body ?? {};
      if (typeof messageId !== 'string' || !QSTASH_MESSAGE_ID_RE.test(messageId.trim())) {
        res.status(400).json({ error: 'ID jadwal Cloud tidak valid.' });
        return;
      }
      const cleanId = messageId.trim();
      const qstash = resolveQStashConfig();
      if (!qstash.configured) {
        res.json({
          data: {
            cancelled: true,
            messageId: cleanId,
            skipped: true,
          },
        });
        return;
      }

      const result = await cancelQStashMessage(qstash, cleanId);
      if (!result.ok) {
        res.status(502).json({
          error: `Gagal membatalkan jadwal Cloud di Upstash QStash (${result.statusCode || 'network'}).`,
        });
        return;
      }

      res.json({
        data: {
          cancelled: true,
          messageId: cleanId,
        },
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Pembatalan jadwal Cloud gagal diproses.',
      });
    }
  });

  app.post(
    '/api/webhook/schedule-status',
    async (req: AuthenticatedApiRequest, res: Response) => {
      try {
        const rawIds: unknown[] = Array.isArray(req.body?.messageIds) ? req.body.messageIds : [];
        const messageIds: string[] = Array.from(
          new Set<string>(
            rawIds
              .filter((v): v is string => typeof v === 'string')
              .map((v) => v.trim())
              .filter((v) => QSTASH_MESSAGE_ID_RE.test(v))
          )
        ).slice(0, 25);

        const qstash = resolveQStashConfig();
        if (!qstash.configured) {
          res.json({
            data: {
              configured: false,
              statuses: {},
            },
          });
          return;
        }

        if (messageIds.length === 0) {
          res.json({
            data: {
              configured: true,
              statuses: {},
            },
          });
          return;
        }

        interface RawQStashStatusEvent {
          time?: number;
          state?: string;
          error?: string;
          responseStatus?: number;
          responseBody?: string;
          retried?: number;
        }

        type VerifiedQStashState = 'pending' | 'delivered' | 'failed' | 'canceled' | 'unknown';
        interface VerifiedQStashItemStatus {
          state: VerifiedQStashState;
          rawState?: string;
          deliveredAtIso?: string;
          statusCode?: number;
          error?: string;
          retryCount?: number;
        }

        const statuses: Record<string, VerifiedQStashItemStatus> = {};
        const CONCURRENCY = 5;

        for (let i = 0; i < messageIds.length; i += CONCURRENCY) {
          const batch = messageIds.slice(i, i + CONCURRENCY);
          await Promise.all(
            batch.map(async (messageId) => {
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 7_000);
              try {
                const eventsUrl = new URL(`${qstash.baseUrl}/v2/events`);
                eventsUrl.searchParams.set('messageId', messageId);
                eventsUrl.searchParams.set('count', '25');

                const resp = await fetch(eventsUrl.toString(), {
                  method: 'GET',
                  headers: {
                    Authorization: `Bearer ${qstash.token}`,
                  },
                  redirect: 'error',
                  signal: controller.signal,
                });

                if (!resp.ok) {
                  statuses[messageId] = { state: 'unknown' };
                  return;
                }

                const payload = (await resp.json().catch(() => ({}))) as {
                  events?: unknown;
                };
                const events = Array.isArray(payload.events)
                  ? (payload.events as RawQStashStatusEvent[])
                  : [];

                if (events.length === 0) {
                  // Double-check active queue message endpoint in case it's still pending without events
                  const msgResp = await fetch(
                    `${qstash.baseUrl}/v2/messages/${encodeURIComponent(messageId)}`,
                    {
                      method: 'GET',
                      headers: {
                        Authorization: `Bearer ${qstash.token}`,
                      },
                      redirect: 'error',
                      signal: controller.signal,
                    }
                  ).catch(() => null);

                  if (msgResp?.ok) {
                    statuses[messageId] = { state: 'pending', rawState: 'CREATED' };
                  } else {
                    statuses[messageId] = { state: 'unknown' };
                  }
                  return;
                }

                const sorted = [...events].sort((a, b) => {
                  const ta = typeof a.time === 'number' && Number.isFinite(a.time) ? a.time : 0;
                  const tb = typeof b.time === 'number' && Number.isFinite(b.time) ? b.time : 0;
                  return tb - ta;
                });

                const latest = sorted[0];
                const rawState =
                  typeof latest.state === 'string' ? latest.state.trim().toUpperCase() : '';
                const latestTimeMs =
                  typeof latest.time === 'number' && Number.isFinite(latest.time) && latest.time > 0
                    ? latest.time > 1e12
                      ? latest.time
                      : latest.time * 1000
                    : 0;
                const responseStatus =
                  typeof latest.responseStatus === 'number' &&
                  Number.isFinite(latest.responseStatus)
                    ? latest.responseStatus
                    : undefined;
                const retryCount =
                  typeof latest.retried === 'number' && Number.isFinite(latest.retried)
                    ? latest.retried
                    : undefined;
                const errDetail =
                  typeof latest.error === 'string' && latest.error.trim()
                    ? latest.error.trim().slice(0, 220)
                    : responseStatus && responseStatus >= 400
                      ? `Webhook merespons HTTP ${responseStatus}`
                      : undefined;

                if (rawState === 'DELIVERED') {
                  statuses[messageId] = {
                    state: 'delivered',
                    rawState,
                    deliveredAtIso: latestTimeMs
                      ? new Date(latestTimeMs).toISOString()
                      : new Date().toISOString(),
                    statusCode: responseStatus ?? 200,
                  };
                } else if (rawState === 'FAILED' || rawState === 'ERROR') {
                  statuses[messageId] = {
                    state: 'failed',
                    rawState,
                    statusCode: responseStatus,
                    error: errDetail || 'Pengiriman Cloud QStash ke Webhook gagal.',
                    retryCount,
                  };
                } else if (rawState === 'CANCELED' || rawState === 'CANCELLED') {
                  statuses[messageId] = {
                    state: 'canceled',
                    rawState,
                    error: 'Jadwal dibatalkan di server Cloud QStash.',
                  };
                } else if (
                  rawState === 'CREATED' ||
                  rawState === 'ACTIVE' ||
                  rawState === 'RETRY' ||
                  rawState === 'IN_PROGRESS'
                ) {
                  statuses[messageId] = {
                    state: 'pending',
                    rawState,
                    statusCode: responseStatus,
                    error: rawState === 'RETRY' ? errDetail : undefined,
                    retryCount,
                  };
                } else {
                  statuses[messageId] = { state: 'unknown', rawState };
                }
              } catch {
                statuses[messageId] = { state: 'unknown' };
              } finally {
                clearTimeout(timeoutId);
              }
            })
          );
        }

        res.json({
          data: {
            configured: true,
            statuses,
          },
        });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Gagal memeriksa status konfirmasi jadwal Cloud QStash.',
        });
      }
    }
  );

  function sanitizeRecoveredHttpsUrl(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 2048) return '';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') return '';
      if (parsed.username || parsed.password) return '';
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host === '::1' ||
        host.endsWith('.local') ||
        host.endsWith('.internal') ||
        !host.includes('.')
      ) {
        return '';
      }
      if (isIP(host) && isPrivateOrReservedIp(host)) return '';
      return parsed.toString();
    } catch {
      return '';
    }
  }

  function decodeQStashPayloadBody(rawBody: unknown, rawBodyBase64?: unknown): Record<string, unknown> | null {
    const candidates: string[] = [];
    if (typeof rawBody === 'string' && rawBody.trim()) {
      candidates.push(rawBody.trim());
    }
    if (typeof rawBodyBase64 === 'string' && rawBodyBase64.trim()) {
      candidates.push(rawBodyBase64.trim());
    }

    for (const candidate of candidates) {
      // 1. Try direct JSON parse
      if (candidate.startsWith('{')) {
        try {
          const parsed = JSON.parse(candidate) as unknown;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return parsed as Record<string, unknown>;
          }
        } catch {
          // continue to base64 attempt
        }
      }
      // 2. Try Base64 decode -> JSON parse (Upstash QStash v2 often base64-encodes event bodies)
      try {
        const decoded = Buffer.from(candidate, 'base64').toString('utf8').trim();
        if (decoded.startsWith('{')) {
          const parsed = JSON.parse(decoded) as unknown;
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return parsed as Record<string, unknown>;
          }
        }
      } catch {
        // ignore invalid base64
      }
    }
    return null;
  }

  function toWibDateAndTime(isoOrMs: string | number): { dateYmd: string; timeHm: string; iso: string } {
    const ms = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
    if (!Number.isFinite(ms)) {
      return { dateYmd: '', timeHm: '', iso: '' };
    }
    const wibMs = ms + 7 * 60 * 60 * 1000;
    const d = new Date(wibMs);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mi = String(d.getUTCMinutes()).padStart(2, '0');
    return {
      dateYmd: `${yyyy}-${mm}-${dd}`,
      timeHm: `${hh}:${mi}`,
      iso: new Date(ms).toISOString(),
    };
  }

  app.post(
    '/api/webhook/recover-scheduled',
    async (req: AuthenticatedApiRequest, res: Response) => {
      try {
        const callerEmail = req.firebaseUser?.email;
        if (!isSuperAdminEmail(callerEmail)) {
          res.status(403).json({
            error: 'Pemulihan jadwal Cloud QStash hanya dapat diakses oleh Super Admin.',
          });
          return;
        }

        const qstash = resolveQStashConfig();
        if (!qstash.configured) {
          res.status(503).json({
            error: 'Cloud Auto-Publish 24/7 (Upstash QStash) belum dikonfigurasi di server.',
            code: 'QSTASH_NOT_CONFIGURED',
          });
          return;
        }

        interface RawQStashEvent {
          time?: number;
          messageId?: string;
          state?: string;
          body?: string;
          bodyBase64?: string;
          notBefore?: number;
        }

        interface MessageTracker {
          messageId: string;
          latestState: string;
          latestTime: number;
          earliestTime: number;
          eventBody?: string;
          eventBodyBase64?: string;
          notBeforeMs?: number;
        }

        const trackers = new Map<string, MessageTracker>();
        let cursor = '';
        let scannedEvents = 0;
        const maxPages = 6;

        for (let page = 0; page < maxPages; page += 1) {
          const url = new URL(`${qstash.baseUrl}/v2/events`);
          url.searchParams.set('count', '100');
          if (cursor) {
            url.searchParams.set('cursor', cursor);
          }

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10_000);
          let payload: { cursor?: unknown; events?: unknown } = {};
          try {
            const upstream = await fetch(url.toString(), {
              method: 'GET',
              headers: {
                Authorization: `Bearer ${qstash.token}`,
              },
              redirect: 'error',
              signal: controller.signal,
            });
            if (!upstream.ok) {
              res.status(502).json({
                error: `Gagal membaca riwayat jadwal dari Upstash QStash (${upstream.status}).`,
              });
              return;
            }
            payload = (await upstream.json().catch(() => ({}))) as {
              cursor?: unknown;
              events?: unknown;
            };
          } finally {
            clearTimeout(timeoutId);
          }

          const events = Array.isArray(payload.events) ? (payload.events as RawQStashEvent[]) : [];
          scannedEvents += events.length;

          for (const ev of events) {
            const msgId = typeof ev.messageId === 'string' ? ev.messageId.trim() : '';
            if (!msgId || !QSTASH_MESSAGE_ID_RE.test(msgId)) continue;
            const evTime = typeof ev.time === 'number' && Number.isFinite(ev.time) ? ev.time : 0;
            const evState = typeof ev.state === 'string' ? ev.state.trim().toUpperCase() : '';
            const rawNotBefore =
              typeof ev.notBefore === 'number' && Number.isFinite(ev.notBefore) && ev.notBefore > 0
                ? ev.notBefore > 1e12
                  ? ev.notBefore
                  : ev.notBefore * 1000
                : undefined;

            const existing = trackers.get(msgId);
            if (!existing) {
              trackers.set(msgId, {
                messageId: msgId,
                latestState: evState || 'CREATED',
                latestTime: evTime,
                earliestTime: evTime,
                eventBody: typeof ev.body === 'string' && ev.body.trim() ? ev.body : undefined,
                eventBodyBase64:
                  typeof ev.bodyBase64 === 'string' && ev.bodyBase64.trim()
                    ? ev.bodyBase64
                    : undefined,
                notBeforeMs: rawNotBefore,
              });
            } else {
              if (evTime >= existing.latestTime && evState) {
                existing.latestState = evState;
                existing.latestTime = evTime;
              }
              if (evTime > 0 && (existing.earliestTime === 0 || evTime < existing.earliestTime)) {
                existing.earliestTime = evTime;
              }
              if (!existing.eventBody && typeof ev.body === 'string' && ev.body.trim()) {
                existing.eventBody = ev.body;
              }
              if (
                !existing.eventBodyBase64 &&
                typeof ev.bodyBase64 === 'string' &&
                ev.bodyBase64.trim()
              ) {
                existing.eventBodyBase64 = ev.bodyBase64;
              }
              if (!existing.notBeforeMs && rawNotBefore) {
                existing.notBeforeMs = rawNotBefore;
              }
            }
          }

          const nextCursor = typeof payload.cursor === 'string' ? payload.cursor.trim() : '';
          if (!nextCursor || events.length === 0) break;
          cursor = nextCursor;
        }

        // Filter out explicitly cancelled messages; prioritize pending first, then recently delivered/failed
        const candidateTrackers = Array.from(trackers.values())
          .filter((t) => t.latestState !== 'CANCELED' && t.latestState !== 'CANCELLED')
          .sort((a, b) => b.latestTime - a.latestTime);

        const PENDING_STATES = new Set(['CREATED', 'ACTIVE', 'RETRY']);

        // Fetch full message payloads from /v2/messages/{id} when pending or when event body is missing
        const trackersNeedingMessageLookup = candidateTrackers
          .filter(
            (t) =>
              PENDING_STATES.has(t.latestState) ||
              (!t.eventBody && !t.eventBodyBase64)
          )
          .slice(0, 45);

        const fetchedMessages = new Map<
          string,
          { body?: string; bodyBase64?: string; notBeforeMs?: number }
        >();

        const CONCURRENCY = 5;
        for (let i = 0; i < trackersNeedingMessageLookup.length; i += CONCURRENCY) {
          const batch = trackersNeedingMessageLookup.slice(i, i + CONCURRENCY);
          await Promise.all(
            batch.map(async (tracker) => {
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 7_000);
              try {
                const resp = await fetch(
                  `${qstash.baseUrl}/v2/messages/${encodeURIComponent(tracker.messageId)}`,
                  {
                    method: 'GET',
                    headers: {
                      Authorization: `Bearer ${qstash.token}`,
                    },
                    redirect: 'error',
                    signal: controller.signal,
                  }
                );
                if (!resp.ok) return;
                const msgJson = (await resp.json().catch(() => null)) as {
                  body?: unknown;
                  bodyBase64?: unknown;
                  notBefore?: unknown;
                } | null;
                if (!msgJson) return;
                const rawNb =
                  typeof msgJson.notBefore === 'number' && Number.isFinite(msgJson.notBefore)
                    ? msgJson.notBefore > 1e12
                      ? msgJson.notBefore
                      : msgJson.notBefore * 1000
                    : undefined;
                fetchedMessages.set(tracker.messageId, {
                  body: typeof msgJson.body === 'string' ? msgJson.body : undefined,
                  bodyBase64:
                    typeof msgJson.bodyBase64 === 'string' ? msgJson.bodyBase64 : undefined,
                  notBeforeMs: rawNb,
                });
              } catch {
                // ignore individual message fetch failures
              } finally {
                clearTimeout(timeoutId);
              }
            })
          );
        }

        interface RecoveredItemRecord {
          messageId: string;
          qstashState: 'pending' | 'delivered' | 'failed';
          scheduledAtIso: string;
          itemId: string;
          brandName: string;
          title: string;
          channel: string;
          contentType: string;
          body: string;
          metadataSummary: string;
          scheduledFor: string;
          scheduledTime: string;
          imageUrl?: string;
          carouselImageUrls?: string[];
          videoUrl?: string;
          videoDurationSec?: number;
          mediaType?: 'image' | 'carousel' | 'video';
          imageAspectRatio?: ImageAspectRatio;
          leadCtaKeyword?: string;
          tiktokCaption?: string;
          publishTargets?: VideoPublishTarget[];
          instagramUserTags?: Array<{ username: string; x: number; y: number }>;
          instagramCollaborators?: string[];
          latestEventTime: number;
        }

        const recoveredByItemKey = new Map<string, RecoveredItemRecord>();

        for (const tracker of candidateTrackers) {
          const fetched = fetchedMessages.get(tracker.messageId);
          const parsedPayload =
            decodeQStashPayloadBody(fetched?.body, fetched?.bodyBase64) ||
            decodeQStashPayloadBody(tracker.eventBody, tracker.eventBodyBase64);

          if (!parsedPayload) continue;
          const isMarketeamPublish =
            parsedPayload.source === 'Marketeam' ||
            parsedPayload.event === 'marketeam.content.publish';
          if (!isMarketeamPublish || parsedPayload.event === 'marketeam.webhook.test') continue;

          const items = Array.isArray(parsedPayload.items) ? parsedPayload.items : [];
          if (items.length === 0) continue;
          const rawItem = items[0] as Record<string, unknown>;
          if (!rawItem || typeof rawItem !== 'object') continue;

          const itemId = typeof rawItem.id === 'string' ? rawItem.id.trim().slice(0, 140) : '';
          const title = typeof rawItem.title === 'string' ? rawItem.title.trim().slice(0, 260) : '';
          if (!itemId && !title) continue;

          const brandName =
            (typeof rawItem.brandName === 'string' && rawItem.brandName.trim()) ||
            (typeof parsedPayload.brandName === 'string' && parsedPayload.brandName.trim()) ||
            'Brand';

          const channelLabel =
            (typeof rawItem.channelLabel === 'string' && rawItem.channelLabel.trim()) ||
            (typeof rawItem.channel === 'string' && rawItem.channel.trim()) ||
            'Instagram';

          const contentType =
            (typeof rawItem.contentType === 'string' && rawItem.contentType.trim()) || 'Content';

          const body = typeof rawItem.body === 'string' ? rawItem.body : '';
          const metadataSummary =
            typeof rawItem.metadataSummary === 'string' ? rawItem.metadataSummary : '';

          const rawCarousel = Array.isArray(rawItem.carouselImageUrls)
            ? rawItem.carouselImageUrls
                .map((u) => sanitizeRecoveredHttpsUrl(u))
                .filter(Boolean)
                .slice(0, 10)
            : [];
          const sanitizedImage =
            sanitizeRecoveredHttpsUrl(rawItem.imageUrl) ||
            sanitizeRecoveredHttpsUrl(rawItem.coverImageUrl) ||
            rawCarousel[0] ||
            '';
          const sanitizedVideo = sanitizeRecoveredHttpsUrl(rawItem.videoUrl);

          const rawMediaType =
            rawItem.mediaType === 'video' ||
            rawItem.mediaType === 'carousel' ||
            rawItem.mediaType === 'image'
              ? rawItem.mediaType
              : sanitizedVideo
                ? 'video'
                : rawCarousel.length > 1
                  ? 'carousel'
                  : 'image';

          const rawAspect =
            typeof rawItem.imageAspectRatio === 'string' &&
            VALID_ASPECT_RATIOS.has(rawItem.imageAspectRatio)
              ? (rawItem.imageAspectRatio as ImageAspectRatio)
              : undefined;

          const rawDuration = Number(rawItem.videoDurationSec);
          const videoDurationSec =
            Number.isFinite(rawDuration) && rawDuration > 0
              ? Math.min(3600, Math.round(rawDuration))
              : undefined;

          const leadCtaKeyword =
            typeof rawItem.leadCtaKeyword === 'string' && rawItem.leadCtaKeyword.trim()
              ? rawItem.leadCtaKeyword.trim().slice(0, 80)
              : undefined;

          const tiktokCaption =
            typeof rawItem.tiktokCaption === 'string' && rawItem.tiktokCaption.trim()
              ? rawItem.tiktokCaption.trim().slice(0, 2200)
              : undefined;

          const publishTargets = Array.isArray(rawItem.publishTargets)
            ? (rawItem.publishTargets.filter(
                (t): t is VideoPublishTarget => t === 'instagram_reels' || t === 'tiktok'
              ) as VideoPublishTarget[])
            : undefined;

          const rawTags = Array.isArray(rawItem.userTags)
            ? rawItem.userTags
            : Array.isArray(rawItem.instagramUserTags)
              ? rawItem.instagramUserTags
              : [];
          const instagramUserTags = rawTags
            .map((entry) => {
              if (!entry || typeof entry !== 'object') return null;
              const rec = entry as Record<string, unknown>;
              const username = String(rec.username ?? '')
                .trim()
                .replace(/^@+/, '')
                .replace(/[^a-zA-Z0-9._]/g, '')
                .slice(0, 30);
              if (!username) return null;
              const x = Math.round(Math.max(0.05, Math.min(0.95, Number(rec.x) || 0.5)) * 100) / 100;
              const y = Math.round(Math.max(0.05, Math.min(0.95, Number(rec.y) || 0.5)) * 100) / 100;
              return { username, x, y };
            })
            .filter((x): x is { username: string; x: number; y: number } => Boolean(x))
            .slice(0, 20);

          const rawCollabs = Array.isArray(rawItem.collaborators)
            ? rawItem.collaborators
            : Array.isArray(rawItem.instagramCollaborators)
              ? rawItem.instagramCollaborators
              : [];
          const instagramCollaborators = rawCollabs
            .map((h) =>
              String(h ?? '')
                .trim()
                .replace(/^@+/, '')
                .replace(/[^a-zA-Z0-9._]/g, '')
                .slice(0, 30)
            )
            .filter(Boolean)
            .slice(0, 3);

          // Resolve exact schedule date/time (WIB)
          const payloadDate =
            (typeof rawItem.scheduledDateWib === 'string' && rawItem.scheduledDateWib.trim()) ||
            (typeof rawItem.scheduledFor === 'string' && rawItem.scheduledFor.trim()) ||
            '';
          const payloadTime =
            (typeof rawItem.scheduledTimeWib === 'string' && rawItem.scheduledTimeWib.trim()) ||
            (typeof rawItem.scheduledTime === 'string' && rawItem.scheduledTime.trim()) ||
            '';
          const payloadIso =
            (typeof rawItem.scheduledAtIso === 'string' && rawItem.scheduledAtIso.trim()) ||
            (typeof parsedPayload.sentAt === 'string' && parsedPayload.sentAt.trim()) ||
            '';

          const fallbackFromNotBefore = toWibDateAndTime(
            fetched?.notBeforeMs || tracker.notBeforeMs || payloadIso || tracker.latestTime
          );
          const scheduledFor =
            /^\d{4}-\d{2}-\d{2}$/.test(payloadDate)
              ? payloadDate
              : fallbackFromNotBefore.dateYmd;
          const scheduledTime =
            /^\d{2}:\d{2}$/.test(payloadTime)
              ? payloadTime
              : fallbackFromNotBefore.timeHm || '09:00';
          const scheduledAtIso =
            payloadIso ||
            fallbackFromNotBefore.iso ||
            (scheduledFor ? `${scheduledFor}T${scheduledTime}:00+07:00` : '');

          const qstashState: 'pending' | 'delivered' | 'failed' = PENDING_STATES.has(
            tracker.latestState
          )
            ? 'pending'
            : tracker.latestState === 'DELIVERED'
              ? 'delivered'
              : 'failed';

          const dedupKey = itemId || `${brandName.toLowerCase()}::${title.toLowerCase()}`;
          const candidate: RecoveredItemRecord = {
            messageId: tracker.messageId,
            qstashState,
            scheduledAtIso,
            itemId: itemId || `recovered_${tracker.messageId.slice(-10)}`,
            brandName,
            title: title || 'Konten Terjadwal',
            channel: channelLabel,
            contentType,
            body,
            metadataSummary,
            scheduledFor,
            scheduledTime,
            imageUrl: sanitizedImage || undefined,
            carouselImageUrls: rawCarousel.length > 0 ? rawCarousel : undefined,
            videoUrl: sanitizedVideo || undefined,
            videoDurationSec,
            mediaType: rawMediaType,
            imageAspectRatio: rawAspect,
            leadCtaKeyword,
            tiktokCaption,
            publishTargets: publishTargets && publishTargets.length > 0 ? publishTargets : undefined,
            instagramUserTags: instagramUserTags.length > 0 ? instagramUserTags : undefined,
            instagramCollaborators:
              instagramCollaborators.length > 0 ? instagramCollaborators : undefined,
            latestEventTime: tracker.latestTime,
          };

          const prev = recoveredByItemKey.get(dedupKey);
          if (!prev) {
            recoveredByItemKey.set(dedupKey, candidate);
          } else {
            // Prefer 'pending' over 'delivered'/'failed', otherwise prefer newer event
            const rank = (s: 'pending' | 'delivered' | 'failed') =>
              s === 'pending' ? 3 : s === 'delivered' ? 2 : 1;
            if (
              rank(candidate.qstashState) > rank(prev.qstashState) ||
              (rank(candidate.qstashState) === rank(prev.qstashState) &&
                candidate.latestEventTime > prev.latestEventTime)
            ) {
              recoveredByItemKey.set(dedupKey, candidate);
            }
          }
        }

        const recoveredItems = Array.from(recoveredByItemKey.values())
          .sort((a, b) => {
            const aTime = Date.parse(a.scheduledAtIso || '') || 0;
            const bTime = Date.parse(b.scheduledAtIso || '') || 0;
            return aTime - bTime;
          })
          .map(({ latestEventTime: _ignored, ...rest }) => rest);

        const pendingCount = recoveredItems.filter((r) => r.qstashState === 'pending').length;
        const deliveredCount = recoveredItems.filter((r) => r.qstashState === 'delivered').length;

        res.json({
          data: {
            items: recoveredItems,
            scannedEvents,
            pendingCount,
            deliveredCount,
          },
        });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Pemulihan jadwal Cloud QStash gagal diproses.',
        });
      }
    }
  );

  app.post('/api/webhook/publish', async (req: Request, res: Response) => {
    try {
      const {
        webhookUrl,
        provider,
        authHeader,
        authToken,
        brandName,
        accountTag,
        items,
        isTest,
      } = req.body ?? {};

      const validated = await validateOutboundWebhookUrl(webhookUrl);
      if ('error' in validated) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const itemList = Array.isArray(items) ? items.slice(0, 30) : [];
      if (!isTest && itemList.length === 0) {
        res.status(400).json({ error: 'Minimal 1 item konten diperlukan untuk dikirim ke Webhook.' });
        return;
      }

      const sentAt = new Date().toISOString();
      const outboundPayload = buildOutboundWebhookPayload({
        req,
        provider,
        brandName,
        accountTag,
        itemList,
        isTest: Boolean(isTest),
        sentAt,
      });

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'Marketeam-AI-Webhook/1.0',
      };

      if (
        typeof authHeader === 'string' &&
        ALLOWED_WEBHOOK_AUTH_HEADERS.has(authHeader) &&
        typeof authToken === 'string' &&
        authToken.trim().length > 0
      ) {
        const sanitizedToken = authToken.replace(/[\r\n]/g, '').trim().slice(0, 512);
        headers[authHeader] =
          authHeader === 'Authorization' && !/^bearer\s+/i.test(sanitizedToken)
            ? `Bearer ${sanitizedToken}`
            : sanitizedToken;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000);

      try {
        const upstream = await fetch(validated.url, {
          method: 'POST',
          headers,
          body: JSON.stringify(outboundPayload),
          redirect: 'error',
          signal: controller.signal,
        });

        const rawResp = await upstream.text().catch(() => '');
        const responsePreview = rawResp.trim().slice(0, 350);

        if (!isTest && !upstream.ok) {
          const firstPubItem = itemList[0] as Record<string, unknown> | undefined;
          const pubTitle =
            typeof firstPubItem?.title === 'string' ? firstPubItem.title.slice(0, 120) : 'Konten';
          void sendServerTelegramAlert(
            `[MARKETEAM ALERT] Pengiriman Webhook gagal\nBrand: ${String(brandName || 'Brand')}\nKonten: ${pubTitle}\nHost: ${validated.host}\nStatus: ${upstream.status} (${responsePreview || upstream.statusText || 'Error'})`
          );
        }

        res.status(upstream.ok ? 200 : 502).json({
          data: {
            ok: upstream.ok,
            statusCode: upstream.status,
            urlHost: validated.host,
            itemCount: itemList.length,
            responsePreview: responsePreview || upstream.statusText || 'OK',
            sentAt,
          },
          error: upstream.ok
            ? undefined
            : `Endpoint Webhook merespons status ${upstream.status}: ${responsePreview || upstream.statusText}`,
        });
      } catch (fetchErr) {
        const isAbort = fetchErr instanceof Error && fetchErr.name === 'AbortError';
        if (!isTest) {
          const firstPubItem = itemList[0] as Record<string, unknown> | undefined;
          const pubTitle =
            typeof firstPubItem?.title === 'string' ? firstPubItem.title.slice(0, 120) : 'Konten';
          void sendServerTelegramAlert(
            `[MARKETEAM ALERT] Koneksi Webhook gagal\nBrand: ${String(brandName || 'Brand')}\nKonten: ${pubTitle}\nHost: ${validated.host}\nAlasan: ${isAbort ? 'Timeout 10 detik' : 'Gagal menghubungi endpoint Webhook'}`
          );
        }
        res.status(502).json({
          error: isAbort
            ? 'Koneksi ke Webhook melewati batas waktu (10 detik).'
            : 'Gagal menghubungi endpoint Webhook. Pastikan URL aktif dan tidak melakukan redirect.',
        });
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Pengiriman Webhook gagal diproses.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Super Admin Agency Hub Status & Telegram Test Alert
  // ---------------------------------------------------------------------------
  app.get('/api/agency/status', (req: AuthenticatedApiRequest, res: Response) => {
    const callerEmail = req.firebaseUser?.email;
    if (!isSuperAdminEmail(callerEmail)) {
      res.status(403).json({
        error: 'Status Agency Hub & Hermes hanya dapat diakses oleh Super Admin.',
      });
      return;
    }

    const telegram = resolveTelegramConfig();
    const qstash = resolveQStashConfig();
    const hermesConfigured = Boolean(resolveHermesBridgeKey());

    res.json({
      data: {
        telegramConfigured: telegram.configured,
        hermesBridgeConfigured: hermesConfigured,
        qstashConfigured: qstash.configured,
        publicBaseUrl: getPublicBaseUrl(req),
      },
    });
  });

  app.post('/api/agency/telegram-test', async (req: AuthenticatedApiRequest, res: Response) => {
    try {
      const callerEmail = req.firebaseUser?.email;
      if (!isSuperAdminEmail(callerEmail)) {
        res.status(403).json({
          error: 'Tes alarm Telegram hanya dapat diakses oleh Super Admin.',
        });
        return;
      }

      const telegram = resolveTelegramConfig();
      if (!telegram.configured) {
        res.status(503).json({
          error:
            'TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID belum diatur di server (Vercel Environment Variables).',
          code: 'TELEGRAM_NOT_CONFIGURED',
        });
        return;
      }

      const sentAt = new Date().toISOString();
      const result = await sendServerTelegramAlert(
        `[MARKETEAM AGENCY] Tes Alarm Telegram berhasil terhubung!\nWaktu: ${sentAt}\nAlarm otomatis aktif untuk setiap kegagalan pengiriman Webhook & jadwal Cloud QStash.`
      );

      if (!result.sent) {
        res.status(502).json({
          error: result.error || 'Gagal mengirim pesan tes ke Telegram.',
        });
        return;
      }

      res.json({
        data: {
          sent: true,
          sentAt,
        },
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Tes alarm Telegram gagal diproses.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Hermes Agent Bridge API (/api/agent-bridge/*)
  // Secured via server-only HERMES_AGENT_API_KEY (constant-time SHA-256 check)
  // ---------------------------------------------------------------------------
  app.get('/api/agent-bridge/capabilities', (req: Request, res: Response) => {
    const telegram = resolveTelegramConfig();
    res.json({
      data: {
        service: 'MARKETEAM Agency Bridge',
        version: '1.0',
        baseUrl: `${getPublicBaseUrl(req)}/api/agent-bridge`,
        telegramConfigured: telegram.configured,
        endpoints: [
          { method: 'GET', path: '/capabilities', description: 'Check bridge status and available tools' },
          { method: 'POST', path: '/research/algorithm', description: 'Run live Algorithm Radar for a brand & platform' },
          { method: 'POST', path: '/research/competitor', description: 'Run Competitor Gap Radar for a brand' },
          { method: 'POST', path: '/research/audience', description: 'Run Audience Voice & Pain-Point Research for a brand' },
          { method: 'POST', path: '/generate/news', description: 'Convert a news URL or pasted article into brand-aligned content drafts' },
          { method: 'POST', path: '/generate/youtube', description: 'Convert a YouTube video URL or transcript into brand-aligned content drafts' },
          { method: 'POST', path: '/generate/threads', description: 'Generate multi-post Threads narrative story for a brand' },
          { method: 'POST', path: '/generate/story', description: 'Generate daily Instagram Story pack for a brand' },
          { method: 'POST', path: '/telegram/send', description: 'Send a plain-text agency brief or alert to Telegram' },
        ],
      },
    });
  });

  app.post('/api/agent-bridge/research/algorithm', async (req: Request, res: Response) => {
    try {
      const { brand, platform, focusNote, language } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Object brand (BrandBrain dengan brandName) wajib dikirim.' });
        return;
      }
      const allowedPlatforms = new Set<AlgorithmRadarPlatform>(ALGORITHM_RADAR_PLATFORMS);
      const safePlatform: AlgorithmRadarPlatform = allowedPlatforms.has(platform)
        ? platform
        : 'Instagram';
      const data = await runAlgorithmRadar({
        brand,
        platform: safePlatform,
        focusNote:
          typeof focusNote === 'string' && focusNote.trim()
            ? focusNote.trim().slice(0, 280)
            : undefined,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal memindai pembaruan algoritma melalui Agent Bridge.');
    }
  });

  app.post('/api/agent-bridge/research/competitor', async (req: Request, res: Response) => {
    try {
      const { brand, customCompetitors, focusNote, language, activeAlgorithmRules } =
        req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Object brand (BrandBrain dengan brandName) wajib dikirim.' });
        return;
      }
      const safeCustomCompetitors = Array.isArray(customCompetitors)
        ? customCompetitors
            .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
            .map((c) => c.trim().slice(0, 100))
            .slice(0, 6)
        : undefined;
      const data = await runCompetitorGapResearch({
        brand,
        customCompetitors: safeCustomCompetitors,
        focusNote:
          typeof focusNote === 'string' && focusNote.trim()
            ? focusNote.trim().slice(0, 280)
            : undefined,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal memindai celah kompetitor melalui Agent Bridge.');
    }
  });

  app.post('/api/agent-bridge/research/audience', async (req: Request, res: Response) => {
    try {
      const { brand, focusTopic, language, activeAlgorithmRules } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Object brand (BrandBrain dengan brandName) wajib dikirim.' });
        return;
      }
      const data = await runAudienceVoiceResearch({
        brand,
        focusTopic:
          typeof focusTopic === 'string' && focusTopic.trim()
            ? focusTopic.trim().slice(0, 200)
            : undefined,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal memindai suara audiens melalui Agent Bridge.');
    }
  });

  app.post('/api/agent-bridge/generate/news', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        newsUrl,
        pastedText,
        formats,
        perspective,
        includeSourceAttribution,
        customAngle,
        language,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Object brand (BrandBrain dengan brandName) wajib dikirim.' });
        return;
      }

      const safeUrl = typeof newsUrl === 'string' && newsUrl.trim() ? sanitizePublicUrl(newsUrl) : null;
      if (typeof newsUrl === 'string' && newsUrl.trim() && !safeUrl) {
        res.status(400).json({ error: 'newsUrl harus berupa URL publik HTTP/HTTPS yang valid.' });
        return;
      }
      const safePastedText =
        typeof pastedText === 'string' ? pastedText.trim().slice(0, 18_000) : '';
      if (!safeUrl && safePastedText.length < 60) {
        res.status(400).json({
          error: 'Kirim newsUrl publik yang valid atau pastedText minimal 60 karakter.',
        });
        return;
      }

      const ALLOWED_FORMATS = new Set<NewsToContentFormat>([
        'carousel',
        'reels_script',
        'feed_caption',
        'whatsapp_broadcast',
        'article_summary',
      ]);
      const requestedFormats: NewsToContentFormat[] = Array.isArray(formats)
        ? Array.from(
            new Set(formats.filter((f): f is NewsToContentFormat => ALLOWED_FORMATS.has(f)))
          ).slice(0, 5)
        : [];
      const safeFormats: NewsToContentFormat[] =
        requestedFormats.length > 0
          ? requestedFormats
          : ['carousel', 'reels_script', 'feed_caption'];

      const ALLOWED_PERSPECTIVES = new Set<NewsToContentPerspective>([
        'official_org',
        'community_story',
        'educational_highlight',
      ]);
      const safePerspective: NewsToContentPerspective = ALLOWED_PERSPECTIVES.has(perspective)
        ? perspective
        : 'community_story';

      const data = await runNewsToContentAgent({
        brand,
        newsUrl: safeUrl || undefined,
        pastedText: safePastedText || undefined,
        formats: safeFormats,
        perspective: safePerspective,
        includeSourceAttribution: includeSourceAttribution !== false,
        customAngle: typeof customAngle === 'string' ? customAngle.trim().slice(0, 500) : undefined,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal mengonversi berita melalui Agent Bridge.');
    }
  });

  app.post('/api/agent-bridge/generate/youtube', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        youtubeUrl,
        startTime,
        endTime,
        pastedTranscript,
        formats,
        perspective,
        splitMode,
        includeSourceAttribution,
        customAngle,
        language,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Object brand (BrandBrain dengan brandName) wajib dikirim.' });
        return;
      }

      let safeYoutubeUrl = '';
      if (typeof youtubeUrl === 'string' && youtubeUrl.trim()) {
        const parsedYt = parseCanonicalYoutubeUrl(youtubeUrl);
        if (!parsedYt) {
          res.status(400).json({ error: 'youtubeUrl tidak valid.' });
          return;
        }
        safeYoutubeUrl = parsedYt.canonicalUrl;
      }

      const safePastedTranscript =
        typeof pastedTranscript === 'string' ? pastedTranscript.trim().slice(0, 18_000) : '';
      if (!safeYoutubeUrl && safePastedTranscript.length < 60) {
        res.status(400).json({
          error: 'Kirim youtubeUrl yang valid atau pastedTranscript minimal 60 karakter.',
        });
        return;
      }

      const TIMESTAMP_PATTERN = /^\d{1,2}:\d{2}(?::\d{2})?$/;
      const safeStartTime =
        typeof startTime === 'string' && TIMESTAMP_PATTERN.test(startTime.trim())
          ? startTime.trim()
          : undefined;
      const safeEndTime =
        typeof endTime === 'string' && TIMESTAMP_PATTERN.test(endTime.trim())
          ? endTime.trim()
          : undefined;

      const ALLOWED_FORMATS = new Set<YoutubeToContentFormat>([
        'carousel',
        'reels_script',
        'feed_caption',
        'whatsapp_broadcast',
        'article_summary',
      ]);
      const requestedFormats: YoutubeToContentFormat[] = Array.isArray(formats)
        ? Array.from(
            new Set(formats.filter((f): f is YoutubeToContentFormat => ALLOWED_FORMATS.has(f)))
          ).slice(0, 5)
        : [];
      const safeFormats: YoutubeToContentFormat[] =
        requestedFormats.length > 0 ? requestedFormats : ['carousel', 'reels_script', 'feed_caption'];

      const ALLOWED_PERSPECTIVES = new Set<YoutubeToContentPerspective>([
        'practitioner_adaptation',
        'step_by_step_tutorial',
        'key_takeaways',
      ]);
      const safePerspective: YoutubeToContentPerspective = ALLOWED_PERSPECTIVES.has(perspective)
        ? perspective
        : 'practitioner_adaptation';

      const safeSplitMode: YoutubeToContentSplitMode =
        splitMode === 'split_3_ideas' ? 'split_3_ideas' : 'single_angle';

      const data = await runYoutubeToContentAgent({
        brand,
        youtubeUrl: safeYoutubeUrl || undefined,
        startTime: safeStartTime,
        endTime: safeEndTime,
        pastedTranscript: safePastedTranscript || undefined,
        formats: safeFormats,
        perspective: safePerspective,
        splitMode: safeSplitMode,
        includeSourceAttribution: includeSourceAttribution !== false,
        customAngle: typeof customAngle === 'string' ? customAngle.trim().slice(0, 500) : undefined,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal mengonversi video YouTube melalui Agent Bridge.');
    }
  });

  app.post('/api/agent-bridge/generate/threads', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        topicOrPremise,
        sourceTitle,
        sourceBody,
        perspective,
        storyStyle,
        postCount,
        language,
        activeAlgorithmRules,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Object brand (BrandBrain dengan brandName) wajib dikirim.' });
        return;
      }

      const safePremise =
        typeof topicOrPremise === 'string' ? topicOrPremise.trim().slice(0, 2000) : '';
      const safeSourceTitle =
        typeof sourceTitle === 'string' ? sourceTitle.trim().slice(0, 200) : '';
      const safeSourceBody =
        typeof sourceBody === 'string' ? sourceBody.trim().slice(0, 6500) : '';

      if (safePremise.length < 8 && safeSourceBody.length < 20 && safeSourceTitle.length < 6) {
        res.status(400).json({
          error: 'Kirim topicOrPremise minimal 8 karakter atau sourceTitle/sourceBody.',
        });
        return;
      }

      const safePerspective: ThreadsStoryPerspective =
        perspective === 'personal-aku' || perspective === 'practitioner-case'
          ? perspective
          : 'auto';
      const safeStoryStyle: ThreadsStoryStyle =
        storyStyle === 'real-case' ||
        storyStyle === 'unpopular-opinion' ||
        storyStyle === 'discussion-spark'
          ? storyStyle
          : 'micro-story';
      const parsedCount = Number(postCount);
      const safePostCount = Number.isFinite(parsedCount)
        ? Math.max(3, Math.min(7, Math.round(parsedCount)))
        : 5;

      const data = await runThreadsStoryGenerator({
        brand,
        topicOrPremise: safePremise || undefined,
        sourceTitle: safeSourceTitle || undefined,
        sourceBody: safeSourceBody || undefined,
        perspective: safePerspective,
        storyStyle: safeStoryStyle,
        postCount: safePostCount,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal membuat utas Threads melalui Agent Bridge.');
    }
  });

  app.post('/api/agent-bridge/generate/story', async (req: Request, res: Response) => {
    try {
      const {
        brand,
        storyTheme,
        topicHint,
        recentQueueTitles,
        variationSeed,
        language,
        activeAlgorithmRules,
      } = req.body ?? {};
      if (!isValidBrand(brand)) {
        res.status(400).json({ error: 'Object brand (BrandBrain dengan brandName) wajib dikirim.' });
        return;
      }

      const ALLOWED_THEMES = new Set<QuickStoryTheme>([
        'auto-surprise',
        'poll-debate',
        'quiz-myth',
        'bts-diary',
        'qa-curhat',
        'soft-cta',
      ]);
      const safeTheme: QuickStoryTheme = ALLOWED_THEMES.has(storyTheme)
        ? storyTheme
        : 'auto-surprise';
      const safeTopicHint =
        typeof topicHint === 'string' && topicHint.trim()
          ? topicHint.trim().slice(0, 280)
          : undefined;
      const safeRecentTitles = Array.isArray(recentQueueTitles)
        ? recentQueueTitles
            .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
            .slice(0, 12)
            .map((t) => t.trim().slice(0, 110))
        : undefined;
      const safeVariationSeed =
        typeof variationSeed === 'string' && variationSeed.trim()
          ? variationSeed.trim().slice(0, 60)
          : undefined;

      const data = await runQuickDailyStoryGenerator({
        brand,
        storyTheme: safeTheme,
        topicHint: safeTopicHint,
        recentQueueTitles: safeRecentTitles,
        variationSeed: safeVariationSeed,
        language: normalizeLanguage(language ?? brand.defaultLanguage),
        activeAlgorithmRules: sanitizeAlgorithmRules(activeAlgorithmRules),
      });
      res.json({ data, model: 'gemini-4-hydrogen' });
    } catch (err) {
      sendAgentError(res, err, 'Gagal membuat paket Instagram Story melalui Agent Bridge.');
    }
  });

  app.post('/api/agent-bridge/telegram/send', async (req: Request, res: Response) => {
    try {
      const { message } = req.body ?? {};
      if (typeof message !== 'string' || message.trim().length < 2) {
        res.status(400).json({ error: 'Field message wajib diisi (minimal 2 karakter).' });
        return;
      }
      const cfg = resolveTelegramConfig();
      if (!cfg.configured) {
        res.status(503).json({
          error: 'Telegram Bot belum dikonfigurasi di server.',
          code: 'TELEGRAM_NOT_CONFIGURED',
        });
        return;
      }
      const result = await sendServerTelegramAlert(message);
      if (!result.sent) {
        res.status(502).json({ error: result.error || 'Gagal mengirim pesan Telegram.' });
        return;
      }
      res.json({
        data: {
          sent: true,
          sentAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal mengirim pesan Telegram.',
      });
    }
  });

  // === MARKETEAM SUPERVISOR / QC HUB API (Ecosystem Orchestration for obee Business Machine, CutFlow, obeeMotion, KineticFlow) ===
  app.get('/api/supervisor/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'marketeam-supervisor-qc',
      version: '1.0',
      modes: ['full', 'rules-only'],
      supportedSources: [
        'obee-business-machine',
        'cutflow',
        'obeemotion',
        'kinetikflow',
      ],
      aiReady: Boolean(process.env.GEMINI_API_KEY?.trim()),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/supervisor/qc', async (req: Request, res: Response) => {
    try {
      const sanitized = sanitizeSupervisorRequest(req.body);
      if (!sanitized.ok) {
        res.status(400).json({
          ok: false,
          error: sanitized.error,
          code: 'SUPERVISOR_INVALID_PAYLOAD',
        });
        return;
      }

      const data = await runSupervisorQc(sanitized.data);
      res.json({
        ok: true,
        data,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('terlalu pendek')) {
        res.status(400).json({
          ok: false,
          error: msg,
          code: 'SUPERVISOR_PAYLOAD_TOO_SHORT',
        });
        return;
      }
      if (msg.includes('GEMINI_API_KEY')) {
        res.status(503).json({
          ok: false,
          error:
            'Layanan AI Supervisor di server MARKETEAM belum siap. Gunakan mode "rules-only" atau periksa konfigurasi server.',
          code: 'SUPERVISOR_AI_UNAVAILABLE',
        });
        return;
      }
      sendAgentError(res, err, 'Gagal menjalankan audit MARKETEAM Supervisor QC.');
    }
  });

  return app;
}
