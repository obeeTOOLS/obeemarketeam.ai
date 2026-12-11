import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEFAULT_SAAS_BILLING_CONFIG,
  DEFAULT_SAAS_INFRA_LINKS,
  isSuperAdminEmail,
  normalizeEmail,
  sanitizeCheckoutUrl,
  sanitizeHttpsInfraUrl,
  TRIAL_CREDIT_LIMIT,
  TRIAL_DURATION_DAYS,
  TRIAL_MAX_BRANDS,
  TRIAL_MAX_TEAM_MEMBERS,
  type PaidPlanId,
  type PlanTierDefinition,
  type SaasBillingConfig,
  type SaasInfraLinksConfig,
  type SubscriptionBillingCycle,
  type SubscriptionGrantRecord,
  type SubscriptionPlanId,
  type SubscriptionStatus,
  type UserSubscriptionRecord,
} from '../shared/saasTypes';
import { db, handleFirestoreError, OperationType } from './firebase';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: unknown }).toDate === 'function') {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return '';
    }
  }
  if (typeof value === 'string') return value;
  return '';
}

function parseUserSubscriptionDoc(uid: string, raw: Record<string, unknown>): UserSubscriptionRecord {
  const planRaw = raw.planId;
  const planId: SubscriptionPlanId =
    planRaw === 'starter' || planRaw === 'pro' || planRaw === 'agency' ? planRaw : 'trial';
  const cycleRaw = raw.billingCycle;
  const billingCycle: SubscriptionBillingCycle =
    cycleRaw === 'monthly' || cycleRaw === 'yearly' ? cycleRaw : 'trial';
  const status: SubscriptionStatus = raw.status === 'suspended' ? 'suspended' : 'active';

  return {
    uid: typeof raw.uid === 'string' && raw.uid ? raw.uid : uid,
    email: typeof raw.email === 'string' ? raw.email : '',
    displayName: typeof raw.displayName === 'string' ? raw.displayName : '',
    planId,
    billingCycle,
    status,
    monthlyCreditLimit:
      typeof raw.monthlyCreditLimit === 'number' && Number.isFinite(raw.monthlyCreditLimit)
        ? Math.max(0, Math.floor(raw.monthlyCreditLimit))
        : TRIAL_CREDIT_LIMIT,
    creditsUsed:
      typeof raw.creditsUsed === 'number' && Number.isFinite(raw.creditsUsed)
        ? Math.max(0, Math.floor(raw.creditsUsed))
        : 0,
    maxBrands:
      typeof raw.maxBrands === 'number' && Number.isFinite(raw.maxBrands)
        ? Math.max(1, Math.floor(raw.maxBrands))
        : TRIAL_MAX_BRANDS,
    maxTeamMembers:
      typeof raw.maxTeamMembers === 'number' && Number.isFinite(raw.maxTeamMembers)
        ? Math.max(0, Math.floor(raw.maxTeamMembers))
        : TRIAL_MAX_TEAM_MEMBERS,
    periodStartedAt: timestampToIso(raw.periodStartedAt),
    expiresAt: timestampToIso(raw.expiresAt),
    adminNote: typeof raw.adminNote === 'string' ? raw.adminNote : '',
    createdAt: timestampToIso(raw.createdAt),
    updatedAt: timestampToIso(raw.updatedAt),
  };
}

function parseSubscriptionGrantDoc(
  grantEmail: string,
  raw: Record<string, unknown>
): SubscriptionGrantRecord {
  const planRaw = raw.planId;
  const planId: PaidPlanId =
    planRaw === 'pro' || planRaw === 'agency' ? planRaw : 'starter';
  const billingCycle: 'monthly' | 'yearly' = raw.billingCycle === 'yearly' ? 'yearly' : 'monthly';

  return {
    email: typeof raw.email === 'string' && raw.email ? raw.email : grantEmail,
    planId,
    billingCycle,
    durationDays:
      typeof raw.durationDays === 'number' && Number.isFinite(raw.durationDays)
        ? Math.max(1, Math.floor(raw.durationDays))
        : 30,
    monthlyCreditLimit:
      typeof raw.monthlyCreditLimit === 'number' && Number.isFinite(raw.monthlyCreditLimit)
        ? Math.max(1, Math.floor(raw.monthlyCreditLimit))
        : DEFAULT_SAAS_BILLING_CONFIG.plans[planId].monthlyCreditLimit,
    maxBrands:
      typeof raw.maxBrands === 'number' && Number.isFinite(raw.maxBrands)
        ? Math.max(1, Math.floor(raw.maxBrands))
        : DEFAULT_SAAS_BILLING_CONFIG.plans[planId].maxBrands,
    maxTeamMembers:
      typeof raw.maxTeamMembers === 'number' && Number.isFinite(raw.maxTeamMembers)
        ? Math.max(0, Math.floor(raw.maxTeamMembers))
        : DEFAULT_SAAS_BILLING_CONFIG.plans[planId].maxTeamMembers,
    adminNote: typeof raw.adminNote === 'string' ? raw.adminNote : '',
    claimedByUid: typeof raw.claimedByUid === 'string' ? raw.claimedByUid : '',
    claimedAt: timestampToIso(raw.claimedAt),
    createdAt: timestampToIso(raw.createdAt),
    updatedAt: timestampToIso(raw.updatedAt),
  };
}

function mergePlanConfig(
  fallback: PlanTierDefinition,
  raw: unknown
): PlanTierDefinition {
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Record<string, unknown>;
  return {
    ...fallback,
    name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 40) : fallback.name,
    audienceLabel:
      typeof r.audienceLabel === 'string' && r.audienceLabel.trim()
        ? r.audienceLabel.trim().slice(0, 120)
        : fallback.audienceLabel,
    monthlyPriceIdr:
      typeof r.monthlyPriceIdr === 'number' && Number.isFinite(r.monthlyPriceIdr) && r.monthlyPriceIdr >= 0
        ? Math.round(r.monthlyPriceIdr)
        : fallback.monthlyPriceIdr,
    yearlyPriceIdr:
      typeof r.yearlyPriceIdr === 'number' && Number.isFinite(r.yearlyPriceIdr) && r.yearlyPriceIdr >= 0
        ? Math.round(r.yearlyPriceIdr)
        : fallback.yearlyPriceIdr,
    monthlyCreditLimit:
      typeof r.monthlyCreditLimit === 'number' && Number.isFinite(r.monthlyCreditLimit) && r.monthlyCreditLimit >= 1
        ? Math.round(r.monthlyCreditLimit)
        : fallback.monthlyCreditLimit,
    maxBrands:
      typeof r.maxBrands === 'number' && Number.isFinite(r.maxBrands) && r.maxBrands >= 1
        ? Math.round(r.maxBrands)
        : fallback.maxBrands,
    maxTeamMembers:
      typeof r.maxTeamMembers === 'number' && Number.isFinite(r.maxTeamMembers) && r.maxTeamMembers >= 0
        ? Math.round(r.maxTeamMembers)
        : fallback.maxTeamMembers,
    mayarMonthlyUrl: sanitizeCheckoutUrl(
      typeof r.mayarMonthlyUrl === 'string' ? r.mayarMonthlyUrl : fallback.mayarMonthlyUrl
    ),
    mayarYearlyUrl: sanitizeCheckoutUrl(
      typeof r.mayarYearlyUrl === 'string' ? r.mayarYearlyUrl : fallback.mayarYearlyUrl
    ),
    lynkMonthlyUrl: sanitizeCheckoutUrl(
      typeof r.lynkMonthlyUrl === 'string' ? r.lynkMonthlyUrl : fallback.lynkMonthlyUrl
    ),
    lynkYearlyUrl: sanitizeCheckoutUrl(
      typeof r.lynkYearlyUrl === 'string' ? r.lynkYearlyUrl : fallback.lynkYearlyUrl
    ),
    highlights: Array.isArray(r.highlights)
      ? r.highlights
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .slice(0, 8)
      : fallback.highlights,
  };
}

export function parseSaasBillingConfig(raw: Record<string, unknown> | undefined): SaasBillingConfig {
  if (!raw) return DEFAULT_SAAS_BILLING_CONFIG;
  const rawPlans = (raw.plans && typeof raw.plans === 'object' ? raw.plans : {}) as Record<
    string,
    unknown
  >;
  return {
    plans: {
      starter: mergePlanConfig(DEFAULT_SAAS_BILLING_CONFIG.plans.starter, rawPlans.starter),
      pro: mergePlanConfig(DEFAULT_SAAS_BILLING_CONFIG.plans.pro, rawPlans.pro),
      agency: mergePlanConfig(DEFAULT_SAAS_BILLING_CONFIG.plans.agency, rawPlans.agency),
    },
    whatsappNumber:
      typeof raw.whatsappNumber === 'string'
        ? raw.whatsappNumber.trim().slice(0, 32)
        : DEFAULT_SAAS_BILLING_CONFIG.whatsappNumber,
    whatsappTemplate:
      typeof raw.whatsappTemplate === 'string' && raw.whatsappTemplate.trim()
        ? raw.whatsappTemplate.trim().slice(0, 600)
        : DEFAULT_SAAS_BILLING_CONFIG.whatsappTemplate,
    announcementNote:
      typeof raw.announcementNote === 'string'
        ? raw.announcementNote.trim().slice(0, 400)
        : DEFAULT_SAAS_BILLING_CONFIG.announcementNote,
    updatedAt: timestampToIso(raw.updatedAt),
  };
}

export async function ensureUserSubscriptionInitialized(user: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<{ claimedGrantPlan?: PaidPlanId; createdTrial?: boolean }> {
  const uid = user.uid.trim();
  const emailLower = normalizeEmail(user.email);
  const displayName = (user.displayName || emailLower.split('@')[0] || 'Pengguna').trim().slice(0, 120);
  if (!uid) return {};

  // Super Admin has unrestricted bypass and does not need a trial subscription row
  if (isSuperAdminEmail(emailLower)) {
    return {};
  }

  const subRef = doc(db, 'subscriptions', uid);
  const grantRef = emailLower ? doc(db, 'subscriptionGrants', emailLower) : null;

  try {
    const [subSnap, grantSnap] = await Promise.all([
      getDoc(subRef),
      grantRef ? getDoc(grantRef).catch(() => null) : Promise.resolve(null),
    ]);

    const unclaimedGrant =
      grantSnap && grantSnap.exists()
        ? parseSubscriptionGrantDoc(emailLower, grantSnap.data() as Record<string, unknown>)
        : null;

    if (unclaimedGrant && unclaimedGrant.claimedByUid === '' && grantRef) {
      const expiresAtTs = Timestamp.fromMillis(
        Date.now() + unclaimedGrant.durationDays * 86_400_000
      );
      const batch = writeBatch(db);
      if (!subSnap.exists()) {
        batch.set(subRef, {
          uid,
          email: emailLower,
          displayName,
          planId: unclaimedGrant.planId,
          billingCycle: unclaimedGrant.billingCycle,
          status: 'active',
          monthlyCreditLimit: unclaimedGrant.monthlyCreditLimit,
          creditsUsed: 0,
          maxBrands: unclaimedGrant.maxBrands,
          maxTeamMembers: unclaimedGrant.maxTeamMembers,
          periodStartedAt: serverTimestamp(),
          expiresAt: expiresAtTs,
          adminNote: unclaimedGrant.adminNote.slice(0, 400),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(subRef, {
          planId: unclaimedGrant.planId,
          billingCycle: unclaimedGrant.billingCycle,
          status: 'active',
          monthlyCreditLimit: unclaimedGrant.monthlyCreditLimit,
          creditsUsed: 0,
          maxBrands: unclaimedGrant.maxBrands,
          maxTeamMembers: unclaimedGrant.maxTeamMembers,
          periodStartedAt: serverTimestamp(),
          expiresAt: expiresAtTs,
          adminNote: unclaimedGrant.adminNote.slice(0, 400),
          updatedAt: serverTimestamp(),
        });
      }
      batch.update(grantRef, {
        claimedByUid: uid,
        claimedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return { claimedGrantPlan: unclaimedGrant.planId };
    }

    if (!subSnap.exists()) {
      const trialExpiresAt = Timestamp.fromMillis(Date.now() + TRIAL_DURATION_DAYS * 86_400_000);
      await setDoc(subRef, {
        uid,
        email: emailLower,
        displayName,
        planId: 'trial',
        billingCycle: 'trial',
        status: 'active',
        monthlyCreditLimit: TRIAL_CREDIT_LIMIT,
        creditsUsed: 0,
        maxBrands: TRIAL_MAX_BRANDS,
        maxTeamMembers: TRIAL_MAX_TEAM_MEMBERS,
        periodStartedAt: serverTimestamp(),
        expiresAt: trialExpiresAt,
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { createdTrial: true };
    }

    // Sync profile metadata if changed
    const existing = subSnap.data() as Record<string, unknown>;
    if (
      (emailLower && existing.email !== emailLower) ||
      (displayName && existing.displayName !== displayName)
    ) {
      await updateDoc(subRef, {
        email: emailLower || (typeof existing.email === 'string' ? existing.email : ''),
        displayName,
        updatedAt: serverTimestamp(),
      });
    }

    return {};
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `subscriptions/${uid}`);
  }
}

export function subscribeUserSubscription(
  billingUid: string,
  onUpdate: (sub: UserSubscriptionRecord | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, 'subscriptions', billingUid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(parseUserSubscriptionDoc(billingUid, snap.data() as Record<string, unknown>));
    },
    (error) => {
      console.error('Subscription listener error:', error);
      onError?.(error);
    }
  );
}

export function subscribeSaasBillingConfig(
  onUpdate: (config: SaasBillingConfig) => void
): Unsubscribe {
  const ref = doc(db, 'saasConfig', 'billing');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(DEFAULT_SAAS_BILLING_CONFIG);
        return;
      }
      onUpdate(parseSaasBillingConfig(snap.data() as Record<string, unknown>));
    },
    () => {
      onUpdate(DEFAULT_SAAS_BILLING_CONFIG);
    }
  );
}

// --- Super Admin Operations (Protected by Firestore Rules isSuperAdmin()) ---

export async function fetchAllSubscriptionsAdmin(): Promise<UserSubscriptionRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'subscriptions'), limit(250)));
    return snap.docs
      .map((d) => parseUserSubscriptionDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'subscriptions');
  }
}

export async function fetchAllSubscriptionGrantsAdmin(): Promise<SubscriptionGrantRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'subscriptionGrants'), limit(250)));
    return snap.docs
      .map((d) => parseSubscriptionGrantDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'subscriptionGrants');
  }
}

export async function adminUpdateUserSubscription(
  uid: string,
  patch: {
    planId?: SubscriptionPlanId;
    billingCycle?: SubscriptionBillingCycle;
    status?: SubscriptionStatus;
    monthlyCreditLimit?: number;
    creditsUsed?: number;
    maxBrands?: number;
    maxTeamMembers?: number;
    expiresAtMs?: number;
    resetPeriodStart?: boolean;
    adminNote?: string;
  }
): Promise<void> {
  const ref = doc(db, 'subscriptions', uid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.planId) payload.planId = patch.planId;
  if (patch.billingCycle) payload.billingCycle = patch.billingCycle;
  if (patch.status) payload.status = patch.status;
  if (typeof patch.monthlyCreditLimit === 'number') {
    payload.monthlyCreditLimit = Math.max(0, Math.min(100000, Math.floor(patch.monthlyCreditLimit)));
  }
  if (typeof patch.creditsUsed === 'number') {
    payload.creditsUsed = Math.max(0, Math.min(100000, Math.floor(patch.creditsUsed)));
  }
  if (typeof patch.maxBrands === 'number') {
    payload.maxBrands = Math.max(1, Math.min(500, Math.floor(patch.maxBrands)));
  }
  if (typeof patch.maxTeamMembers === 'number') {
    payload.maxTeamMembers = Math.max(0, Math.min(200, Math.floor(patch.maxTeamMembers)));
  }
  if (typeof patch.expiresAtMs === 'number' && Number.isFinite(patch.expiresAtMs)) {
    payload.expiresAt = Timestamp.fromMillis(patch.expiresAtMs);
  }
  if (patch.resetPeriodStart) {
    payload.periodStartedAt = serverTimestamp();
  }
  if (typeof patch.adminNote === 'string') {
    payload.adminNote = patch.adminNote.trim().slice(0, 400);
  }

  try {
    await updateDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `subscriptions/${uid}`);
  }
}

export async function adminUpsertSubscriptionGrant(input: {
  email: string;
  planId: PaidPlanId;
  billingCycle: 'monthly' | 'yearly';
  durationDays: number;
  monthlyCreditLimit: number;
  maxBrands: number;
  maxTeamMembers: number;
  adminNote: string;
}): Promise<void> {
  const emailLower = normalizeEmail(input.email);
  if (!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(emailLower)) {
    throw new Error('Format alamat email pembeli tidak valid.');
  }

  const ref = doc(db, 'subscriptionGrants', emailLower);
  try {
    const existing = await getDoc(ref);
    const common = {
      email: emailLower,
      planId: input.planId,
      billingCycle: input.billingCycle,
      durationDays: Math.max(1, Math.min(1825, Math.floor(input.durationDays))),
      monthlyCreditLimit: Math.max(1, Math.min(100000, Math.floor(input.monthlyCreditLimit))),
      maxBrands: Math.max(1, Math.min(500, Math.floor(input.maxBrands))),
      maxTeamMembers: Math.max(0, Math.min(200, Math.floor(input.maxTeamMembers))),
      adminNote: input.adminNote.trim().slice(0, 400),
      claimedByUid: '',
      updatedAt: serverTimestamp(),
    };

    if (existing.exists()) {
      await updateDoc(ref, common);
    } else {
      await setDoc(ref, {
        ...common,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `subscriptionGrants/${emailLower}`);
  }
}

export async function adminDeleteUserSubscription(uid: string): Promise<void> {
  const cleanUid = uid.trim();
  if (!cleanUid) return;
  try {
    await deleteDoc(doc(db, 'subscriptions', cleanUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `subscriptions/${cleanUid}`);
  }
}

export async function adminDeleteSubscriptionGrant(email: string): Promise<void> {
  const emailLower = normalizeEmail(email);
  if (!emailLower) return;
  try {
    await deleteDoc(doc(db, 'subscriptionGrants', emailLower));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `subscriptionGrants/${emailLower}`);
  }
}

export async function adminSaveSaasBillingConfig(config: SaasBillingConfig): Promise<void> {
  const sanitizedPlans: Record<PaidPlanId, PlanTierDefinition> = {
    starter: mergePlanConfig(DEFAULT_SAAS_BILLING_CONFIG.plans.starter, config.plans.starter),
    pro: mergePlanConfig(DEFAULT_SAAS_BILLING_CONFIG.plans.pro, config.plans.pro),
    agency: mergePlanConfig(DEFAULT_SAAS_BILLING_CONFIG.plans.agency, config.plans.agency),
  };

  try {
    await setDoc(doc(db, 'saasConfig', 'billing'), {
      plans: sanitizedPlans,
      whatsappNumber: config.whatsappNumber.trim().slice(0, 32),
      whatsappTemplate: (
        config.whatsappTemplate.trim() || DEFAULT_SAAS_BILLING_CONFIG.whatsappTemplate
      ).slice(0, 600),
      announcementNote: config.announcementNote.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'saasConfig/billing');
  }
}

export async function fetchAdminInfraLinks(): Promise<SaasInfraLinksConfig> {
  try {
    const snap = await getDoc(doc(db, 'saasConfig', 'infra'));
    if (!snap.exists()) {
      return { ...DEFAULT_SAAS_INFRA_LINKS };
    }
    const d = snap.data() as Record<string, unknown>;
    return {
      firestoreDataUrl:
        sanitizeHttpsInfraUrl(typeof d.firestoreDataUrl === 'string' ? d.firestoreDataUrl : '') ||
        DEFAULT_SAAS_INFRA_LINKS.firestoreDataUrl,
      firestoreRulesUrl:
        sanitizeHttpsInfraUrl(typeof d.firestoreRulesUrl === 'string' ? d.firestoreRulesUrl : '') ||
        DEFAULT_SAAS_INFRA_LINKS.firestoreRulesUrl,
      vercelUrl:
        sanitizeHttpsInfraUrl(typeof d.vercelUrl === 'string' ? d.vercelUrl : '') ||
        DEFAULT_SAAS_INFRA_LINKS.vercelUrl,
      githubUrl:
        sanitizeHttpsInfraUrl(typeof d.githubUrl === 'string' ? d.githubUrl : '') ||
        DEFAULT_SAAS_INFRA_LINKS.githubUrl,
      customNote: typeof d.customNote === 'string' ? d.customNote.slice(0, 500) : '',
    };
  } catch {
    return { ...DEFAULT_SAAS_INFRA_LINKS };
  }
}

export async function adminSaveInfraLinks(config: SaasInfraLinksConfig): Promise<SaasInfraLinksConfig> {
  const sanitized: SaasInfraLinksConfig = {
    firestoreDataUrl: sanitizeHttpsInfraUrl(config.firestoreDataUrl),
    firestoreRulesUrl: sanitizeHttpsInfraUrl(config.firestoreRulesUrl),
    vercelUrl: sanitizeHttpsInfraUrl(config.vercelUrl),
    githubUrl: sanitizeHttpsInfraUrl(config.githubUrl),
    customNote: (config.customNote || '').trim().slice(0, 500),
  };

  try {
    await setDoc(doc(db, 'saasConfig', 'infra'), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
    return sanitized;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'saasConfig/infra');
    return sanitized;
  }
}
