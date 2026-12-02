import { createVerify } from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  signInProvider: string;
}

export interface AuthenticatedApiRequest extends Request {
  firebaseUser?: VerifiedFirebaseUser;
}

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedProjectId: string | null = null;
let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiresAt = 0;

function resolveFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;

  const envId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    '';
  if (envId) {
    cachedProjectId = envId;
    return envId;
  }

  try {
    const req = createRequire(import.meta.url);
    const bundledConfig = req('../../firebase-applet-config.json') as { projectId?: unknown };
    if (typeof bundledConfig?.projectId === 'string' && bundledConfig.projectId.trim()) {
      cachedProjectId = bundledConfig.projectId.trim();
      return cachedProjectId;
    }
  } catch {
    // fallback to filesystem candidates below
  }

  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const candidatePaths = [
    path.resolve(moduleDir, '../../firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
  ];

  for (const cfgPath of candidatePaths) {
    try {
      const raw = readFileSync(cfgPath, 'utf8');
      const parsed = JSON.parse(raw) as { projectId?: unknown };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        cachedProjectId = parsed.projectId.trim();
        return cachedProjectId;
      }
    } catch {
      // try next path
    }
  }

  return '';
}

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 300;
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (!match) return 300;
  const parsed = Number(match[1]);
  if (!Number.isFinite(parsed) || parsed < 60) return 300;
  return Math.min(parsed, 24 * 60 * 60);
}

async function fetchGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(GOOGLE_CERTS_URL, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) {
      if (cachedCerts) return cachedCerts;
      throw new Error(`Failed to fetch Firebase public keys (${response.status})`);
    }
    const certs = (await response.json()) as Record<string, string>;
    const maxAgeSec = parseMaxAgeSeconds(response.headers.get('cache-control'));
    cachedCerts = certs;
    cachedCertsExpiresAt = now + maxAgeSec * 1000;
    return certs;
  } finally {
    clearTimeout(timer);
  }
}

function decodeBase64UrlToBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const json = decodeBase64UrlToBuffer(segment).toString('utf8');
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

interface FirebaseJwtHeader {
  alg?: unknown;
  kid?: unknown;
}

interface FirebaseJwtPayload {
  aud?: unknown;
  iss?: unknown;
  sub?: unknown;
  exp?: unknown;
  iat?: unknown;
  auth_time?: unknown;
  email?: unknown;
  email_verified?: unknown;
  firebase?: {
    sign_in_provider?: unknown;
  };
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser> {
  const projectId = resolveFirebaseProjectId();
  if (!projectId) {
    throw new Error('Konfigurasi Firebase Project ID tidak ditemukan di server.');
  }

  const parts = idToken.split('.');
  if (parts.length !== 3 || parts.some((p) => !p)) {
    throw new Error('Format token autentikasi tidak valid.');
  }

  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = decodeBase64UrlJson<FirebaseJwtHeader>(headerSeg);
  const payload = decodeBase64UrlJson<FirebaseJwtPayload>(payloadSeg);
  if (!header || !payload) {
    throw new Error('Token autentikasi rusak atau tidak dapat dibaca.');
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid.trim()) {
    throw new Error('Algoritma atau key ID token autentikasi tidak valid.');
  }

  let certs = await fetchGooglePublicCerts(false);
  let certPem = certs[header.kid];
  if (!certPem) {
    certs = await fetchGooglePublicCerts(true);
    certPem = certs[header.kid];
  }
  if (!certPem) {
    throw new Error('Kunci verifikasi token Google tidak ditemukan atau sudah kedaluwarsa.');
  }

  const signingInput = `${headerSeg}.${payloadSeg}`;
  const signature = decodeBase64UrlToBuffer(sigSeg);
  const verifier = createVerify('RSA-SHA256');
  verifier.update(signingInput);
  verifier.end();
  const signatureValid = verifier.verify(certPem, signature);
  if (!signatureValid) {
    throw new Error('Tanda tangan token login Google tidak valid.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const clockSkewSec = 300;
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  const iat = typeof payload.iat === 'number' ? payload.iat : 0;
  const authTime = typeof payload.auth_time === 'number' ? payload.auth_time : 0;

  if (exp <= nowSec - 30) {
    throw new Error('Sesi login Google sudah kedaluwarsa. Silakan muat ulang atau masuk kembali.');
  }
  if (iat > nowSec + clockSkewSec) {
    throw new Error('Timestamp token autentikasi tidak valid.');
  }
  if (authTime > nowSec + clockSkewSec) {
    throw new Error('Waktu autentikasi token tidak valid.');
  }

  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  if (payload.aud !== projectId || payload.iss !== expectedIssuer) {
    throw new Error('Token autentikasi tidak cocok dengan proyek Firebase aplikasi ini.');
  }

  const uid = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  if (!uid || uid.length > 128) {
    throw new Error('Identitas pengguna pada token tidak valid.');
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const emailVerified = payload.email_verified === true;
  const signInProvider =
    typeof payload.firebase?.sign_in_provider === 'string'
      ? payload.firebase.sign_in_provider
      : '';

  if (!emailVerified && signInProvider !== 'google.com') {
    throw new Error('Akun Google yang terverifikasi diperlukan untuk mengakses fitur ini.');
  }

  return {
    uid,
    email,
    emailVerified: emailVerified || signInProvider === 'google.com',
    signInProvider,
  };
}

export function extractBearerToken(req: Request): string {
  const raw = req.get('authorization') || '';
  const match = /^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/i.exec(
    raw.trim()
  );
  return match ? match[1] : '';
}

export async function requireFirebaseAuth(
  req: AuthenticatedApiRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({
      error:
        'Sesi login Google dibutuhkan untuk menggunakan fitur AI, Upload Media, dan Webhook. Klik tombol "Masuk Google" di pojok kanan atas terlebih dahulu.',
      code: 'AUTH_REQUIRED',
      retryable: false,
    });
    return;
  }

  try {
    const verified = await verifyFirebaseIdToken(token);
    req.firebaseUser = verified;
    next();
  } catch (err) {
    res.status(401).json({
      error:
        err instanceof Error
          ? err.message
          : 'Sesi login Google tidak valid atau kedaluwarsa. Silakan masuk ulang.',
      code: 'AUTH_INVALID',
      retryable: false,
    });
  }
}

interface RateBucket {
  timestamps: number[];
}

export function createSlidingWindowRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
  message: string;
}) {
  const buckets = new Map<string, RateBucket>();
  let lastCleanupAt = Date.now();

  return function rateLimitMiddleware(
    req: AuthenticatedApiRequest,
    res: Response,
    next: NextFunction
  ): void {
    const now = Date.now();
    const cutoff = now - options.windowMs;

    if (now - lastCleanupAt > 60_000 && buckets.size > 500) {
      for (const [k, bucket] of buckets.entries()) {
        bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
        if (bucket.timestamps.length === 0) buckets.delete(k);
      }
      lastCleanupAt = now;
    }

    const identityKey =
      req.firebaseUser?.uid ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';
    const fullKey = `${options.keyPrefix}:${identityKey}`;
    const existing = buckets.get(fullKey) ?? { timestamps: [] };
    existing.timestamps = existing.timestamps.filter((t) => t > cutoff);

    if (existing.timestamps.length >= options.maxRequests) {
      const oldestMs = existing.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldestMs + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: `${options.message} Coba lagi dalam ${retryAfterSec} detik.`,
        code: 'RATE_LIMITED',
        retryable: true,
        retryAfterSec,
      });
      return;
    }

    existing.timestamps.push(now);
    buckets.set(fullKey, existing);
    next();
  };
}
