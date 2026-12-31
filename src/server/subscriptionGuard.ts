import type { NextFunction, Response } from 'express';
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  canAccessSaasFeature,
  FEATURE_ENTITLEMENTS,
  getCreditCostForEndpoint,
  getFeatureUpgradeMessage,
  getPlanDisplayName,
  isSuperAdminEmail,
  type SaasFeatureId,
  type SubscriptionPlanId,
  type SubscriptionStatus,
} from '../shared/saasTypes.ts';
import { extractBearerToken, type AuthenticatedApiRequest } from './firebaseAuthGuard.ts';

export type VerifiedSubscriptionRequest = AuthenticatedApiRequest & {
  verifiedPlanId?: SubscriptionPlanId;
  isVerifiedSuperAdmin?: boolean;
};

interface FirebaseRestConfig {
  projectId: string;
  databaseId: string;
}

interface ParsedFirestoreSubscription {
  planId: SubscriptionPlanId;
  status: SubscriptionStatus;
  monthlyCreditLimit: number;
  creditsUsed: number;
  expiresAtMs: number;
}

const VALID_UID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

let cachedRestConfig: FirebaseRestConfig | null = null;
const pendingCreditsByUid = new Map<string, number>();

function resolveFirebaseRestConfig(): FirebaseRestConfig {
  if (cachedRestConfig) return cachedRestConfig;

  let projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    '';
  let databaseId =
    process.env.FIRESTORE_DATABASE_ID?.trim() ||
    process.env.VITE_FIRESTORE_DATABASE_ID?.trim() ||
    '';

  if (!projectId || !databaseId) {
    try {
      const req = createRequire(import.meta.url);
      const bundled = req('../../firebase-applet-config.json') as {
        projectId?: unknown;
        firestoreDatabaseId?: unknown;
      };
      if (!projectId && typeof bundled?.projectId === 'string') {
        projectId = bundled.projectId.trim();
      }
      if (!databaseId && typeof bundled?.firestoreDatabaseId === 'string') {
        databaseId = bundled.firestoreDatabaseId.trim();
      }
    } catch {
      // fallback below
    }
  }

  if (!projectId || !databaseId) {
    const moduleDir = path.dirname(fileURLToPath(import.meta.url));
    const candidates = [
      path.resolve(moduleDir, '../../firebase-applet-config.json'),
      path.resolve(process.cwd(), 'firebase-applet-config.json'),
      path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
    ];
    for (const cfgPath of candidates) {
      try {
        const raw = readFileSync(cfgPath, 'utf8');
        const parsed = JSON.parse(raw) as {
          projectId?: unknown;
          firestoreDatabaseId?: unknown;
        };
        if (!projectId && typeof parsed.projectId === 'string') {
          projectId = parsed.projectId.trim();
        }
        if (!databaseId && typeof parsed.firestoreDatabaseId === 'string') {
          databaseId = parsed.firestoreDatabaseId.trim();
        }
        if (projectId && databaseId) break;
      } catch {
        // try next
      }
    }
  }

  cachedRestConfig = {
    projectId,
    databaseId: databaseId || '(default)',
  };
  return cachedRestConfig;
}

function readFsString(fields: Record<string, unknown>, key: string, fallback = ''): string {
  const raw = fields[key] as { stringValue?: unknown } | undefined;
  return typeof raw?.stringValue === 'string' ? raw.stringValue : fallback;
}

function readFsNumber(fields: Record<string, unknown>, key: string, fallback = 0): number {
  const raw = fields[key] as { integerValue?: unknown; doubleValue?: unknown } | undefined;
  if (typeof raw?.integerValue === 'string' || typeof raw?.integerValue === 'number') {
    const n = Number(raw.integerValue);
    if (Number.isFinite(n)) return n;
  }
  if (typeof raw?.doubleValue === 'number' && Number.isFinite(raw.doubleValue)) {
    return raw.doubleValue;
  }
  return fallback;
}

function readFsTimestampMs(fields: Record<string, unknown>, key: string): number {
  const raw = fields[key] as { timestampValue?: unknown } | undefined;
  if (typeof raw?.timestampValue === 'string') {
    const ms = Date.parse(raw.timestampValue);
    if (Number.isFinite(ms)) return ms;
  }
  return 0;
}

async function fetchSubscriptionDocViaRest(
  billingUid: string,
  idToken: string
): Promise<{ status: 'ok'; doc: ParsedFirestoreSubscription } | { status: 'not_found' } | { status: 'forbidden' } | { status: 'error'; message: string }> {
  const { projectId, databaseId } = resolveFirebaseRestConfig();
  if (!projectId) {
    return { status: 'error', message: 'Konfigurasi Firebase Project tidak tersedia.' };
  }

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/subscriptions/${encodeURIComponent(
    billingUid
  )}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      signal: controller.signal,
    });

    if (resp.status === 404) return { status: 'not_found' };
    if (resp.status === 403 || resp.status === 401) return { status: 'forbidden' };
    if (!resp.ok) {
      return { status: 'error', message: `Gagal memeriksa status langganan (${resp.status}).` };
    }

    const payload = (await resp.json()) as { fields?: Record<string, unknown> };
    const fields = payload.fields ?? {};
    const rawPlan = readFsString(fields, 'planId', 'trial');
    const planId: SubscriptionPlanId =
      rawPlan === 'starter' || rawPlan === 'pro' || rawPlan === 'agency' ? rawPlan : 'trial';
    const rawStatus = readFsString(fields, 'status', 'active');
    const status: SubscriptionStatus = rawStatus === 'suspended' ? 'suspended' : 'active';

    return {
      status: 'ok',
      doc: {
        planId,
        status,
        monthlyCreditLimit: Math.max(0, Math.floor(readFsNumber(fields, 'monthlyCreditLimit', 10))),
        creditsUsed: Math.max(0, Math.floor(readFsNumber(fields, 'creditsUsed', 0))),
        expiresAtMs: readFsTimestampMs(fields, 'expiresAt'),
      },
    };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Koneksi verifikasi kuota terputus.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function deductCreditsAtomicallyViaRest(
  billingUid: string,
  creditCost: number,
  idToken: string
): Promise<boolean> {
  if (creditCost <= 0) return true;
  const { projectId, databaseId } = resolveFirebaseRestConfig();
  if (!projectId) return false;

  const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents:commit`;
  const docPath = `projects/${projectId}/databases/${databaseId}/documents/subscriptions/${billingUid}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const resp = await fetch(commitUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        writes: [
          {
            transform: {
              document: docPath,
              fieldTransforms: [
                {
                  fieldPath: 'creditsUsed',
                  increment: { integerValue: String(creditCost) },
                },
                {
                  fieldPath: 'updatedAt',
                  setToServerValue: 'REQUEST_TIME',
                },
              ],
            },
          },
        ],
      }),
      signal: controller.signal,
    });
    return resp.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function reservePendingCredits(uid: string, cost: number): void {
  if (cost <= 0) return;
  pendingCreditsByUid.set(uid, (pendingCreditsByUid.get(uid) ?? 0) + cost);
}

function releasePendingCredits(uid: string, cost: number): void {
  if (cost <= 0) return;
  const next = (pendingCreditsByUid.get(uid) ?? 0) - cost;
  if (next <= 0) {
    pendingCreditsByUid.delete(uid);
  } else {
    pendingCreditsByUid.set(uid, next);
  }
}

function readFsBoolean(fields: Record<string, unknown>, key: string): boolean {
  const raw = fields[key] as { booleanValue?: unknown } | undefined;
  return raw?.booleanValue === true;
}

async function fetchWorkspaceMemberRoleViaRest(
  workspaceOwnerUid: string,
  memberUid: string,
  idToken: string
): Promise<
  | { status: 'ok'; role: 'editor' | 'viewer' }
  | { status: 'forbidden' }
  | { status: 'error'; message: string }
> {
  const { projectId, databaseId } = resolveFirebaseRestConfig();
  if (!projectId) {
    return { status: 'error', message: 'Konfigurasi Firebase Project tidak tersedia.' };
  }

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/workspaces/${encodeURIComponent(
    workspaceOwnerUid
  )}/members/${encodeURIComponent(memberUid)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
      signal: controller.signal,
    });
    if (resp.status === 404 || resp.status === 403 || resp.status === 401) {
      return { status: 'forbidden' };
    }
    if (!resp.ok) {
      return { status: 'error', message: `Gagal memverifikasi keanggotaan tim (${resp.status}).` };
    }
    const payload = (await resp.json()) as { fields?: Record<string, unknown> };
    const role = readFsString(payload.fields ?? {}, 'role', 'viewer') === 'editor' ? 'editor' : 'viewer';
    return { status: 'ok', role };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Koneksi verifikasi anggota tim terputus.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWorkspaceIsSuperAdminViaRest(
  workspaceOwnerUid: string,
  idToken: string
): Promise<boolean> {
  const { projectId, databaseId } = resolveFirebaseRestConfig();
  if (!projectId) return false;

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/workspaces/${encodeURIComponent(
    workspaceOwnerUid
  )}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
      signal: controller.signal,
    });
    if (!resp.ok) return false;
    const payload = (await resp.json()) as { fields?: Record<string, unknown> };
    return readFsBoolean(payload.fields ?? {}, 'isSuperAdminWorkspace');
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function runTeamMembershipLookupViaRest(
  fieldPath: 'memberUid' | 'memberEmail',
  value: string,
  idToken: string
): Promise<{ status: 'ok'; hasMembership: boolean } | { status: 'error'; message: string }> {
  const { projectId, databaseId } = resolveFirebaseRestConfig();
  if (!projectId) {
    return { status: 'error', message: 'Konfigurasi Firebase Project tidak tersedia.' };
  }
  if (!value) {
    return { status: 'ok', hasMembership: false };
  }

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents:runQuery`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'workspaceMemberships' }],
          where: {
            fieldFilter: {
              field: { fieldPath },
              op: 'EQUAL',
              value: { stringValue: value },
            },
          },
          limit: 10,
        },
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      return {
        status: 'error',
        message: `Gagal memverifikasi status keanggotaan tim (${resp.status}).`,
      };
    }
    const rows = (await resp.json()) as Array<{
      document?: { fields?: Record<string, unknown> };
    }>;
    if (!Array.isArray(rows)) {
      return { status: 'ok', hasMembership: false };
    }
    const hasMembership = rows.some((row) => {
      const fields = row.document?.fields;
      if (!fields) return false;
      const status = readFsString(fields, 'status', '');
      return status === 'active' || status === 'pending';
    });
    return { status: 'ok', hasMembership };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Koneksi verifikasi tim terputus.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function checkUserHasTeamMembershipViaRest(
  userUid: string,
  userEmail: string | undefined,
  idToken: string
): Promise<{ status: 'ok'; hasMembership: boolean } | { status: 'error'; message: string }> {
  const byUid = await runTeamMembershipLookupViaRest('memberUid', userUid, idToken);
  if (byUid.status === 'error') return byUid;
  if (byUid.hasMembership) return byUid;
  const emailLower = (userEmail || '').trim().toLowerCase();
  if (!emailLower) return { status: 'ok', hasMembership: false };
  return runTeamMembershipLookupViaRest('memberEmail', emailLower, idToken);
}

export async function requireActiveSubscriptionAndCredits(
  req: AuthenticatedApiRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const user = req.firebaseUser;
  if (!user) {
    res.status(401).json({
      error: 'Sesi login Google dibutuhkan.',
      code: 'AUTH_REQUIRED',
      retryable: false,
    });
    return;
  }

  // Super Admin always has unrestricted access
  if (isSuperAdminEmail(user.email)) {
    const vReq = req as VerifiedSubscriptionRequest;
    vReq.isVerifiedSuperAdmin = true;
    vReq.verifiedPlanId = 'agency';
    next();
    return;
  }

  const idToken = extractBearerToken(req);
  if (!idToken) {
    res.status(401).json({
      error: 'Token sesi Google tidak ditemukan.',
      code: 'AUTH_REQUIRED',
      retryable: false,
    });
    return;
  }

  const rawHeaderOwner = (req.get('x-workspace-owner-id') || '').trim();
  const billingUid =
    rawHeaderOwner && VALID_UID_RE.test(rawHeaderOwner) ? rawHeaderOwner : user.uid;
  const isSharedWorkspaceCall = billingUid !== user.uid;

  // Seat-Follows-Owner: verify active team membership & editor role when calling inside a shared workspace
  if (isSharedWorkspaceCall) {
    const memberCheck = await fetchWorkspaceMemberRoleViaRest(billingUid, user.uid, idToken);
    if (memberCheck.status === 'forbidden') {
      res.status(403).json({
        error: 'Anda tidak terdaftar sebagai anggota aktif pada workspace ini.',
        code: 'WORKSPACE_FORBIDDEN',
        retryable: false,
      });
      return;
    }
    if (memberCheck.status === 'error') {
      res.status(503).json({
        error: `Tidak dapat memverifikasi keanggotaan workspace saat ini: ${memberCheck.message}`,
        code: 'WORKSPACE_CHECK_UNAVAILABLE',
        retryable: true,
      });
      return;
    }
    if (memberCheck.role !== 'editor') {
      res.status(403).json({
        error:
          'Peran Anda di workspace ini adalah Viewer (Baca Saja) sehingga tidak dapat menjalankan agen AI.',
        code: 'WORKSPACE_VIEWER_READ_ONLY',
        retryable: false,
      });
      return;
    }

    // Active editor inside a Super Admin-owned workspace inherits unlimited entitlement automatically
    const ownerIsSuperAdmin = await fetchWorkspaceIsSuperAdminViaRest(billingUid, idToken);
    if (ownerIsSuperAdmin) {
      const vReq = req as VerifiedSubscriptionRequest;
      vReq.isVerifiedSuperAdmin = true;
      vReq.verifiedPlanId = 'agency';
      next();
      return;
    }
  }

  const pathname = (req.originalUrl || req.path || '').split('?')[0];
  const isWebhookRoute = pathname.startsWith('/api/webhook/');
  const creditCost = isWebhookRoute ? 0 : getCreditCostForEndpoint(pathname);

  const fetched = await fetchSubscriptionDocViaRest(billingUid, idToken);

  if (fetched.status === 'forbidden') {
    res.status(403).json({
      error: 'Anda tidak memiliki izin akses untuk workspace ini.',
      code: 'WORKSPACE_FORBIDDEN',
      retryable: false,
    });
    return;
  }

  // Strict Assistant Quota Guard:
  // If a pure team assistant (no paid personal SaaS plan) tries to run any API/AI call
  // outside their assigned shared workspace, block it immediately to protect API quota.
  if (
    !isSharedWorkspaceCall &&
    (fetched.status === 'not_found' || (fetched.status === 'ok' && fetched.doc.planId === 'trial'))
  ) {
    const teamCheck = await checkUserHasTeamMembershipViaRest(user.uid, user.email, idToken);
    if (teamCheck.status === 'error') {
      res.status(503).json({
        error: `Tidak dapat memverifikasi izin workspace Anda saat ini: ${teamCheck.message}`,
        code: 'ASSISTANT_CHECK_UNAVAILABLE',
        retryable: true,
      });
      return;
    }
    if (teamCheck.hasMembership) {
      res.status(403).json({
        error:
          'Akun Anda terdaftar sebagai Anggota Tim / Asisten. Fitur AI hanya diizinkan berjalan di dalam Workspace Tim yang disediakan pemilik — tidak dapat digunakan di workspace pribadi.',
        code: 'ASSISTANT_WORKSPACE_ONLY',
        retryable: false,
      });
      return;
    }
  }

  if (fetched.status === 'not_found') {
    res.status(402).json({
      error: isSharedWorkspaceCall
        ? 'Paket Pemilik Workspace belum aktif atau sedang disiapkan. Hubungi pemilik workspace untuk memverifikasi status paket.'
        : 'Akun Trial Gratis Anda sedang disiapkan. Tunggu 1–2 detik atau muat ulang halaman lalu coba kembali.',
      code: 'SUBSCRIPTION_INITIALIZING',
      retryable: false,
    });
    return;
  }

  if (fetched.status === 'error') {
    res.status(503).json({
      error: `Tidak dapat memverifikasi kuota paket Anda saat ini: ${fetched.message}`,
      code: 'SUBSCRIPTION_CHECK_UNAVAILABLE',
      retryable: true,
    });
    return;
  }

  const sub = fetched.doc;
  const nowMs = Date.now();
  const planLabel = getPlanDisplayName(sub.planId);

  if (sub.status !== 'active') {
    res.status(402).json({
      error: isSharedWorkspaceCall
        ? 'Akses Pemilik Workspace sedang ditangguhkan (Mode Baca & Ekspor). Hubungi pemilik workspace.'
        : 'Akses akun sedang ditangguhkan (Mode Baca & Ekspor). Hubungi Admin Marketeam untuk mengaktifkan kembali.',
      code: 'ACCOUNT_SUSPENDED',
      retryable: false,
    });
    return;
  }

  if (!sub.expiresAtMs || nowMs >= sub.expiresAtMs) {
    res.status(402).json({
      error: isSharedWorkspaceCall
        ? `Masa aktif paket ${planLabel} Pemilik Workspace telah berakhir. Hubungi pemilik workspace untuk memperpanjang paket.`
        : sub.planId === 'trial'
        ? 'Masa Trial Gratis 7 hari Anda telah berakhir. Data tetap bisa dilihat & diekspor; silakan upgrade paket untuk melanjutkan.'
        : `Masa aktif paket ${planLabel} telah berakhir. Data tetap bisa dilihat & diekspor; silakan perpanjang paket untuk melanjutkan.`,
      code: sub.planId === 'trial' ? 'TRIAL_EXPIRED' : 'SUBSCRIPTION_EXPIRED',
      retryable: false,
    });
    return;
  }

  const inFlight = pendingCreditsByUid.get(billingUid) ?? 0;
  const effectiveUsed = sub.creditsUsed + inFlight;
  const effectiveRemaining = Math.max(0, sub.monthlyCreditLimit - effectiveUsed);

  if (effectiveRemaining <= 0) {
    res.status(402).json({
      error: isSharedWorkspaceCall
        ? `Kuota Kredit AI paket ${planLabel} Pemilik Workspace telah habis (${sub.creditsUsed}/${sub.monthlyCreditLimit}). Hubungi pemilik workspace untuk top-up atau upgrade.`
        : `Kuota Kredit AI bulan ini telah habis (${sub.creditsUsed}/${sub.monthlyCreditLimit}). Seluruh fitur dikunci kecuali lihat & ekspor data — upgrade paket untuk melanjutkan.`,
      code: 'QUOTA_EXCEEDED',
      retryable: false,
      creditsUsed: sub.creditsUsed,
      monthlyCreditLimit: sub.monthlyCreditLimit,
    });
    return;
  }

  const requiredFeature: SaasFeatureId | null =
    pathname === '/api/webhook/schedule'
      ? 'auto_webhook_24_7'
      : isWebhookRoute
        ? 'manual_webhook'
        : pathname === '/api/agents/text-to-audio' || pathname === '/api/agents/broll-director'
          ? 'voiceover_broll'
          : null;

  if (requiredFeature && !canAccessSaasFeature(sub.planId, requiredFeature)) {
    const meta = FEATURE_ENTITLEMENTS[requiredFeature];
    res.status(402).json({
      error: getFeatureUpgradeMessage(requiredFeature),
      code: 'PLAN_UPGRADE_REQUIRED',
      featureId: requiredFeature,
      requiredPlan: meta.minPlan,
      retryable: false,
    });
    return;
  }

  const vReq = req as VerifiedSubscriptionRequest;
  vReq.verifiedPlanId = sub.planId;
  vReq.isVerifiedSuperAdmin = false;

  if (creditCost > 0 && effectiveUsed + creditCost > sub.monthlyCreditLimit) {
    res.status(402).json({
      error: `Sisa Kredit AI Anda (${effectiveRemaining} kredit) tidak mencukupi untuk tugas ini (${creditCost} kredit). Upgrade paket atau hubungi Admin untuk top-up kuota.`,
      code: 'INSUFFICIENT_CREDITS',
      retryable: false,
      creditsUsed: sub.creditsUsed,
      monthlyCreditLimit: sub.monthlyCreditLimit,
      requiredCredits: creditCost,
    });
    return;
  }

  if (creditCost > 0) {
    res.setHeader('X-AI-Credit-Cost', String(creditCost));
    reservePendingCredits(billingUid, creditCost);

    let released = false;
    const finalize = () => {
      if (released) return;
      released = true;
      const succeeded = res.statusCode >= 200 && res.statusCode < 300;
      if (succeeded) {
        void deductCreditsAtomicallyViaRest(billingUid, creditCost, idToken).finally(() => {
          releasePendingCredits(billingUid, creditCost);
        });
      } else {
        releasePendingCredits(billingUid, creditCost);
      }
    };

    res.on('finish', finalize);
    res.on('close', finalize);
  }

  next();
}
