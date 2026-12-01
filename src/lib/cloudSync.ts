import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  BrandBrain,
  CampaignKit,
  ContentCalendarOutput,
  ContentQueueItem,
  WebhookDispatchLog,
  WebhookProfilesStore,
} from '../shared/marketingTypes';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
  loadSavedDriveFolderId,
  saveDriveFolderId,
} from './googleDriveAssets';

// Track original Firestore createdAt timestamps so updates preserve immutable createdAt verbatim
const knownCreatedAt = new Map<string, Timestamp>();

export function clearKnownCloudTimestamps(): void {
  knownCreatedAt.clear();
}

export function sanitizeFirestoreId(raw: string, prefix: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${prefix}_${Date.now()}`;
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value : fallback;
  const trimmed = str.length > maxLen ? str.slice(0, maxLen) : str;
  return trimmed;
}

function clampNonEmpty(value: unknown, maxLen: number, fallback: string): string {
  const str = typeof value === 'string' ? value.trim() : '';
  const safe = str.length > 0 ? str : fallback;
  return safe.length > maxLen ? safe.slice(0, maxLen) : safe;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (
    value !== null &&
    typeof value === 'object' &&
    !(value instanceof Timestamp) &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function timestampToIso(value: unknown, fallbackIso?: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return fallbackIso ?? new Date().toISOString();
}

function buildBrandPayload(
  brand: BrandBrain,
  uid: string,
  existingCreated?: Timestamp
): Record<string, unknown> {
  const safeId = sanitizeFirestoreId(brand.id, 'brand');
  const competitors = Array.isArray(brand.competitors)
    ? brand.competitors
        .map((c) => clampString(c, 120).trim())
        .filter(Boolean)
        .slice(0, 20)
    : [];

  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    brandName: clampNonEmpty(brand.brandName, 120, 'Brand'),
    industryNiche: clampString(brand.industryNiche, 300),
    productDetails: clampString(brand.productDetails, 4000),
    usp: clampString(brand.usp, 2000),
    targetAudience: stripUndefinedDeep({
      demographics: clampString(brand.targetAudience?.demographics, 600),
      psychographics: clampString(brand.targetAudience?.psychographics, 800),
      corePainPoints: Array.isArray(brand.targetAudience?.corePainPoints)
        ? brand.targetAudience.corePainPoints.map((p) => clampString(p, 240)).slice(0, 15)
        : [],
    }),
    toneOfVoice: stripUndefinedDeep({
      style: clampString(brand.toneOfVoice?.style, 500),
      doUse: Array.isArray(brand.toneOfVoice?.doUse)
        ? brand.toneOfVoice.doUse.map((d) => clampString(d, 200)).slice(0, 20)
        : [],
      avoidWords: Array.isArray(brand.toneOfVoice?.avoidWords)
        ? brand.toneOfVoice.avoidWords.map((w) => clampString(w, 120)).slice(0, 30)
        : [],
    }),
    competitors,
    defaultLanguage: brand.defaultLanguage === 'en' ? 'en' : 'id',
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (brand.brandMode === 'personal' || brand.brandMode === 'business') {
    payload.brandMode = brand.brandMode;
  }
  if (brand.personalProfile) {
    payload.personalProfile = stripUndefinedDeep(brand.personalProfile);
  }
  if (Array.isArray(brand.showcaseProjects)) {
    payload.showcaseProjects = stripUndefinedDeep(brand.showcaseProjects.slice(0, 25));
  }
  if (brand.visualIdentity) {
    const cleanVisual = { ...brand.visualIdentity };
    if (cleanVisual.logoDataUrl && cleanVisual.logoDataUrl.length > 350_000) {
      delete cleanVisual.logoDataUrl;
    }
    payload.visualIdentity = stripUndefinedDeep(cleanVisual);
  }

  return payload;
}

const VALID_AGENTS = new Set([
  'orchestrator',
  'researcher',
  'copywriter',
  'ads',
  'seo',
  'analyst',
]);
const VALID_STATUSES = new Set([
  'Draft',
  'In Production',
  'Approved',
  'Scheduled',
  'Published',
]);
const VALID_RATIOS = new Set(['1:1', '4:5', '9:16', '16:9']);

function buildQueueItemPayload(
  item: ContentQueueItem,
  uid: string,
  existingCreated?: Timestamp
): Record<string, unknown> {
  const safeId = sanitizeFirestoreId(item.id, 'q');
  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    brandName: clampNonEmpty(item.brandName, 120, 'Brand'),
    title: clampNonEmpty(item.title, 300, 'Tanpa Judul'),
    agentSource: VALID_AGENTS.has(item.agentSource) ? item.agentSource : 'copywriter',
    channel: clampNonEmpty(item.channel, 100, 'Instagram'),
    contentType: clampNonEmpty(item.contentType, 160, 'Konten'),
    body: clampString(item.body, 40000),
    metadataSummary: clampString(item.metadataSummary, 400),
    status: VALID_STATUSES.has(item.status) ? item.status : 'Draft',
    scheduledFor: clampString(item.scheduledFor, 64),
    revisionCount: Math.max(0, Math.min(10000, Math.round(Number(item.revisionCount) || 0))),
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (item.campaignId) {
    payload.campaignId = clampString(item.campaignId, 128);
  }
  if (item.publishedAt) {
    payload.publishedAt = clampString(item.publishedAt, 64);
  }
  if (item.publishedUrl) {
    payload.publishedUrl = clampString(item.publishedUrl, 500);
  }
  if (item.imageUrl) {
    payload.imageUrl = clampString(item.imageUrl, 1000);
  }
  if (Array.isArray(item.carouselImageUrls) && item.carouselImageUrls.length > 0) {
    payload.carouselImageUrls = item.carouselImageUrls
      .map((u) => clampString(u, 1000).trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  if (item.imageAspectRatio && VALID_RATIOS.has(item.imageAspectRatio)) {
    payload.imageAspectRatio = item.imageAspectRatio;
  }

  return payload;
}

function buildCampaignPayload(
  kit: CampaignKit,
  uid: string,
  existingCreated?: Timestamp
): Record<string, unknown> {
  const safeId = sanitizeFirestoreId(kit.id, 'cmp');
  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    brandId: clampNonEmpty(kit.brandId, 128, 'brand'),
    brandName: clampNonEmpty(kit.brandName, 120, 'Brand'),
    goal: clampNonEmpty(kit.goal, 1000, 'Kampanye'),
    adObjective:
      kit.adObjective === 'Traffic' || kit.adObjective === 'Leads' || kit.adObjective === 'Sales'
        ? kit.adObjective
        : 'Leads',
    language: kit.language === 'en' ? 'en' : 'id',
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (kit.orchestratorBrief) payload.orchestratorBrief = stripUndefinedDeep(kit.orchestratorBrief);
  if (kit.marketResearch) payload.marketResearch = stripUndefinedDeep(kit.marketResearch);
  if (kit.contentStrategy) payload.contentStrategy = stripUndefinedDeep(kit.contentStrategy);
  if (kit.performanceAds) payload.performanceAds = stripUndefinedDeep(kit.performanceAds);
  if (kit.seoContent) payload.seoContent = stripUndefinedDeep(kit.seoContent);

  return payload;
}

function buildCalendarPayload(
  brandId: string,
  cal: ContentCalendarOutput,
  uid: string,
  existingCreated?: Timestamp
): Record<string, unknown> {
  const safeBrandId = sanitizeFirestoreId(brandId, 'brand');
  const slots = Array.isArray(cal.slots) ? cal.slots.slice(0, 60) : [];
  const derivedStartDate = slots[0]?.scheduledDate || new Date().toISOString().slice(0, 10);
  return {
    brandId: safeBrandId,
    ownerId: uid,
    monthTheme: clampNonEmpty(cal.monthTheme, 300, 'Kalender Konten'),
    startDate: clampNonEmpty(derivedStartDate, 32, new Date().toISOString().slice(0, 10)),
    strategyNote: clampString(cal.strategySummary, 2000),
    slots: stripUndefinedDeep(slots),
    createdAt: existingCreated ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export interface WorkspaceMetaCloudData {
  activeBrandId: string;
  driveFolderId?: string;
  webhookProfiles?: WebhookProfilesStore;
  webhookLogs?: WebhookDispatchLog[];
}

export interface LocalWorkspaceBundle {
  brands: BrandBrain[];
  activeBrandId: string;
  campaigns: CampaignKit[];
  queue: ContentQueueItem[];
  calendarsByBrand: Record<string, ContentCalendarOutput>;
  webhookProfiles: WebhookProfilesStore;
  webhookLogs: WebhookDispatchLog[];
}

export async function ensureCloudWorkspaceInitialized(
  uid: string,
  localData: LocalWorkspaceBundle
): Promise<{ migratedFromLocal: boolean; itemCount: number }> {
  const rootPath = `workspaces/${uid}`;
  const rootRef = doc(db, 'workspaces', uid);

  let existingRootSnap;
  try {
    existingRootSnap = await getDoc(rootRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, rootPath);
  }

  if (existingRootSnap.exists()) {
    const data = existingRootSnap.data();
    if (data?.createdAt instanceof Timestamp) {
      knownCreatedAt.set(rootPath, data.createdAt);
    }
    return { migratedFromLocal: false, itemCount: 0 };
  }

  // First time signing in on this account: migrate existing local device data into Firestore
  const safeActiveBrandId = sanitizeFirestoreId(
    localData.activeBrandId || localData.brands[0]?.id || 'brand_default',
    'brand'
  );

  const rootPayload: Record<string, unknown> = {
    ownerId: uid,
    activeBrandId: safeActiveBrandId,
    driveFolderId: clampString(loadSavedDriveFolderId() || DEFAULT_GOOGLE_DRIVE_FOLDER_ID, 128),
    webhookProfiles: stripUndefinedDeep(localData.webhookProfiles),
    webhookLogs: stripUndefinedDeep((localData.webhookLogs ?? []).slice(0, 40)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(rootRef, rootPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, rootPath);
  }

  // Re-fetch createdAt timestamp for root so future updates keep it immutable
  try {
    const fresh = await getDoc(rootRef);
    const createdTs = fresh.data()?.createdAt;
    if (createdTs instanceof Timestamp) {
      knownCreatedAt.set(rootPath, createdTs);
    }
  } catch {
    // will be populated by onSnapshot immediately
  }

  const uploaded = await uploadBundleItemsToCloud(uid, localData);
  return { migratedFromLocal: true, itemCount: uploaded };
}

export async function uploadBundleItemsToCloud(
  uid: string,
  localData: LocalWorkspaceBundle
): Promise<number> {
  const ops: Array<{ path: string; ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];

  for (const brand of localData.brands) {
    const safeId = sanitizeFirestoreId(brand.id, 'brand');
    const path = `workspaces/${uid}/brands/${safeId}`;
    ops.push({
      path,
      ref: doc(db, 'workspaces', uid, 'brands', safeId),
      data: buildBrandPayload(brand, uid, knownCreatedAt.get(path)),
    });
  }

  for (const item of localData.queue) {
    const safeId = sanitizeFirestoreId(item.id, 'q');
    const path = `workspaces/${uid}/queue/${safeId}`;
    ops.push({
      path,
      ref: doc(db, 'workspaces', uid, 'queue', safeId),
      data: buildQueueItemPayload(item, uid, knownCreatedAt.get(path)),
    });
  }

  for (const kit of localData.campaigns.slice(0, 20)) {
    const safeId = sanitizeFirestoreId(kit.id, 'cmp');
    const path = `workspaces/${uid}/campaigns/${safeId}`;
    ops.push({
      path,
      ref: doc(db, 'workspaces', uid, 'campaigns', safeId),
      data: buildCampaignPayload(kit, uid, knownCreatedAt.get(path)),
    });
  }

  for (const [brandId, cal] of Object.entries(localData.calendarsByBrand || {})) {
    const safeBrandId = sanitizeFirestoreId(brandId, 'brand');
    const path = `workspaces/${uid}/calendars/${safeBrandId}`;
    ops.push({
      path,
      ref: doc(db, 'workspaces', uid, 'calendars', safeBrandId),
      data: buildCalendarPayload(safeBrandId, cal, uid, knownCreatedAt.get(path)),
    });
  }

  // Commit in chunks of 40 docs to respect Firestore batch limits
  const CHUNK_SIZE = 40;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(op.ref, op.data);
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, chunk[0]?.path ?? `workspaces/${uid}`);
    }
  }

  return ops.length;
}

export async function saveCloudWorkspaceMeta(
  uid: string,
  meta: WorkspaceMetaCloudData
): Promise<void> {
  const rootPath = `workspaces/${uid}`;
  const rootRef = doc(db, 'workspaces', uid);
  let createdTs = knownCreatedAt.get(rootPath);

  if (!createdTs) {
    try {
      const snap = await getDoc(rootRef);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(rootPath, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, rootPath);
    }
  }

  const payload: Record<string, unknown> = {
    ownerId: uid,
    activeBrandId: sanitizeFirestoreId(meta.activeBrandId, 'brand'),
    driveFolderId: clampString(
      meta.driveFolderId || loadSavedDriveFolderId() || DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
      128
    ),
    createdAt: createdTs ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (meta.webhookProfiles) {
    payload.webhookProfiles = stripUndefinedDeep(meta.webhookProfiles);
  }
  if (meta.webhookLogs) {
    payload.webhookLogs = stripUndefinedDeep(meta.webhookLogs.slice(0, 40));
  }

  try {
    await setDoc(rootRef, payload);
  } catch (err) {
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, rootPath);
  }
}

export async function upsertCloudBrand(uid: string, brand: BrandBrain): Promise<void> {
  const safeId = sanitizeFirestoreId(brand.id, 'brand');
  const path = `workspaces/${uid}/brands/${safeId}`;
  const ref = doc(db, 'workspaces', uid, 'brands', safeId);
  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }
  try {
    await setDoc(ref, buildBrandPayload(brand, uid, createdTs));
  } catch (err) {
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudBrand(uid: string, brandId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(brandId, 'brand');
  const path = `workspaces/${uid}/brands/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'brands', safeId));
    knownCreatedAt.delete(path);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertCloudQueueItem(uid: string, item: ContentQueueItem): Promise<void> {
  const safeId = sanitizeFirestoreId(item.id, 'q');
  const path = `workspaces/${uid}/queue/${safeId}`;
  const ref = doc(db, 'workspaces', uid, 'queue', safeId);
  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }
  try {
    await setDoc(ref, buildQueueItemPayload(item, uid, createdTs));
  } catch (err) {
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function upsertCloudQueueItems(
  uid: string,
  items: ContentQueueItem[]
): Promise<void> {
  if (items.length === 0) return;
  const CHUNK_SIZE = 40;
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    const chunk = items.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    let firstPath = `workspaces/${uid}/queue`;
    for (const item of chunk) {
      const safeId = sanitizeFirestoreId(item.id, 'q');
      const path = `workspaces/${uid}/queue/${safeId}`;
      firstPath = path;
      batch.set(
        doc(db, 'workspaces', uid, 'queue', safeId),
        buildQueueItemPayload(item, uid, knownCreatedAt.get(path))
      );
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, firstPath);
    }
  }
}

export async function deleteCloudQueueItem(uid: string, itemId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(itemId, 'q');
  const path = `workspaces/${uid}/queue/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'queue', safeId));
    knownCreatedAt.delete(path);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertCloudCampaign(uid: string, kit: CampaignKit): Promise<void> {
  const safeId = sanitizeFirestoreId(kit.id, 'cmp');
  const path = `workspaces/${uid}/campaigns/${safeId}`;
  const ref = doc(db, 'workspaces', uid, 'campaigns', safeId);
  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }
  try {
    await setDoc(ref, buildCampaignPayload(kit, uid, createdTs));
  } catch (err) {
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function upsertCloudCalendar(
  uid: string,
  brandId: string,
  cal: ContentCalendarOutput
): Promise<void> {
  const safeBrandId = sanitizeFirestoreId(brandId, 'brand');
  const path = `workspaces/${uid}/calendars/${safeBrandId}`;
  const ref = doc(db, 'workspaces', uid, 'calendars', safeBrandId);
  let createdTs = knownCreatedAt.get(path);
  if (!createdTs) {
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        knownCreatedAt.set(path, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }
  try {
    await setDoc(ref, buildCalendarPayload(safeBrandId, cal, uid, createdTs));
  } catch (err) {
    handleFirestoreError(err, createdTs ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export interface CloudWorkspaceListeners {
  onMeta: (meta: WorkspaceMetaCloudData) => void;
  onBrands: (brands: BrandBrain[]) => void;
  onQueue: (items: ContentQueueItem[]) => void;
  onCampaigns: (campaigns: CampaignKit[]) => void;
  onCalendars: (calendarsByBrand: Record<string, ContentCalendarOutput>) => void;
  onError: (err: Error) => void;
}

export function subscribeCloudWorkspace(
  uid: string,
  callbacks: CloudWorkspaceListeners
): () => void {
  const unsubs: Unsubscribe[] = [];

  const handleErr = (err: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  // 1. Root workspace metadata
  const rootPath = `workspaces/${uid}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'workspaces', uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data?.createdAt instanceof Timestamp) {
          knownCreatedAt.set(rootPath, data.createdAt);
        }
        if (typeof data?.driveFolderId === 'string' && data.driveFolderId.trim()) {
          saveDriveFolderId(data.driveFolderId.trim());
        }
        callbacks.onMeta({
          activeBrandId: String(data?.activeBrandId || ''),
          driveFolderId: typeof data?.driveFolderId === 'string' ? data.driveFolderId : undefined,
          webhookProfiles: data?.webhookProfiles as WebhookProfilesStore | undefined,
          webhookLogs: Array.isArray(data?.webhookLogs)
            ? (data.webhookLogs as WebhookDispatchLog[])
            : undefined,
        });
      },
      (err) => handleErr(err, OperationType.GET, rootPath)
    )
  );

  // 2. Brands subcollection (explicit where ownerId == uid to match hardened allow list)
  const brandsPath = `workspaces/${uid}/brands`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'workspaces', uid, 'brands'), where('ownerId', '==', uid)),
      (snap) => {
        const list: BrandBrain[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d?.createdAt instanceof Timestamp) {
            knownCreatedAt.set(`${brandsPath}/${docSnap.id}`, d.createdAt);
          }
          list.push({
            id: String(d.id || docSnap.id),
            brandName: String(d.brandName || 'Brand'),
            brandMode: d.brandMode === 'personal' ? 'personal' : 'business',
            personalProfile: d.personalProfile,
            showcaseProjects: Array.isArray(d.showcaseProjects) ? d.showcaseProjects : undefined,
            industryNiche: String(d.industryNiche || ''),
            productDetails: String(d.productDetails || ''),
            usp: String(d.usp || ''),
            targetAudience: d.targetAudience ?? {
              demographics: '',
              psychographics: '',
              corePainPoints: [],
            },
            toneOfVoice: d.toneOfVoice ?? { style: '', doUse: [], avoidWords: [] },
            competitors: Array.isArray(d.competitors) ? d.competitors : [],
            defaultLanguage: d.defaultLanguage === 'en' ? 'en' : 'id',
            visualIdentity: d.visualIdentity,
            updatedAt: timestampToIso(d.updatedAt),
          });
        });
        list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        callbacks.onBrands(list);
      },
      (err) => handleErr(err, OperationType.LIST, brandsPath)
    )
  );

  // 3. Content Queue subcollection
  const queuePath = `workspaces/${uid}/queue`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'workspaces', uid, 'queue'), where('ownerId', '==', uid)),
      (snap) => {
        const list: ContentQueueItem[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d?.createdAt instanceof Timestamp) {
            knownCreatedAt.set(`${queuePath}/${docSnap.id}`, d.createdAt);
          }
          list.push({
            id: String(d.id || docSnap.id),
            campaignId: typeof d.campaignId === 'string' ? d.campaignId : undefined,
            brandName: String(d.brandName || 'Brand'),
            title: String(d.title || 'Tanpa Judul'),
            agentSource: d.agentSource ?? 'copywriter',
            channel: String(d.channel || 'Instagram'),
            contentType: String(d.contentType || 'Konten'),
            body: String(d.body || ''),
            metadataSummary: String(d.metadataSummary || ''),
            status: d.status ?? 'Draft',
            scheduledFor: String(d.scheduledFor || ''),
            publishedAt: typeof d.publishedAt === 'string' ? d.publishedAt : undefined,
            publishedUrl: typeof d.publishedUrl === 'string' ? d.publishedUrl : undefined,
            imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : undefined,
            carouselImageUrls: Array.isArray(d.carouselImageUrls)
              ? d.carouselImageUrls
              : undefined,
            imageAspectRatio: d.imageAspectRatio,
            revisionCount: Number(d.revisionCount) || 0,
            updatedAt: timestampToIso(d.updatedAt),
          });
        });
        list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        callbacks.onQueue(list);
      },
      (err) => handleErr(err, OperationType.LIST, queuePath)
    )
  );

  // 4. Campaigns subcollection
  const campaignsPath = `workspaces/${uid}/campaigns`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'workspaces', uid, 'campaigns'), where('ownerId', '==', uid)),
      (snap) => {
        const list: CampaignKit[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d?.createdAt instanceof Timestamp) {
            knownCreatedAt.set(`${campaignsPath}/${docSnap.id}`, d.createdAt);
          }
          list.push({
            id: String(d.id || docSnap.id),
            brandId: String(d.brandId || ''),
            brandName: String(d.brandName || 'Brand'),
            goal: String(d.goal || ''),
            adObjective: d.adObjective ?? 'Leads',
            language: d.language === 'en' ? 'en' : 'id',
            useSearchGrounding: Boolean(d.marketResearch?.sources?.length),
            includeSeo: Boolean(d.seoContent),
            createdAt: timestampToIso(d.createdAt),
            orchestratorBrief: d.orchestratorBrief,
            marketResearch: d.marketResearch,
            contentStrategy: d.contentStrategy,
            performanceAds: d.performanceAds,
            seoContent: d.seoContent,
            revisionCounts: {},
          });
        });
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onCampaigns(list);
      },
      (err) => handleErr(err, OperationType.LIST, campaignsPath)
    )
  );

  // 5. Calendars subcollection
  const calendarsPath = `workspaces/${uid}/calendars`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'workspaces', uid, 'calendars'), where('ownerId', '==', uid)),
      (snap) => {
        const map: Record<string, ContentCalendarOutput> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d?.createdAt instanceof Timestamp) {
            knownCreatedAt.set(`${calendarsPath}/${docSnap.id}`, d.createdAt);
          }
          const bId = String(d.brandId || docSnap.id);
          const slots = Array.isArray(d.slots) ? d.slots : [];
          const pillarDistribution = {
            awareness: 0,
            engagement: 0,
            socialProof: 0,
            conversion: 0,
          };
          for (const slot of slots) {
            const p = String(slot?.pillar || '').toLowerCase();
            if (p.includes('awareness')) pillarDistribution.awareness += 1;
            else if (p.includes('engagement')) pillarDistribution.engagement += 1;
            else if (p.includes('social')) pillarDistribution.socialProof += 1;
            else if (p.includes('conversion')) pillarDistribution.conversion += 1;
          }
          map[bId] = {
            monthTheme: String(d.monthTheme || ''),
            strategySummary: String(d.strategyNote || ''),
            pillarDistribution,
            slots,
          };
        });
        callbacks.onCalendars(map);
      },
      (err) => handleErr(err, OperationType.LIST, calendarsPath)
    )
  );

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}
