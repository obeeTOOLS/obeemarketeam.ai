import {
  NEUTRAL_STARTER_BRAND_ID,
  createDefaultResearchRadarStore,
  createNeutralStarterBrand,
  type BrandBrain,
  type BrandWebhookOverride,
  type CampaignKit,
  type ContentCalendarOutput,
  type ContentQueueItem,
  type PerformanceReportRecord,
  type ResearchRadarStore,
  type WebhookConfig,
  type WebhookDispatchLog,
  type WebhookProfilesStore,
} from '../shared/marketingTypes';

const STORAGE_KEYS = {
  brands: 'marketeam_ai_brands_v1',
  activeBrandId: 'marketeam_ai_active_brand_v1',
  campaigns: 'marketeam_ai_campaigns_v1',
  queue: 'marketeam_ai_queue_v1',
  calendars: 'marketeam_ai_calendars_v1',
  performanceReports: 'marketeam_ai_performance_reports_v1',
  researchRadar: 'marketeam_ai_research_radar_v1',
  webhookConfig: 'marketeam_ai_webhook_config_v1',
  webhookProfiles: 'marketeam_ai_webhook_profiles_v2',
  webhookLogs: 'marketeam_ai_webhook_logs_v1',
  localOwnerUid: 'marketeam_ai_local_owner_uid_v1',
  cloudSyncedUid: 'marketeam_ai_cloud_synced_uid_v1',
};

const DRIVE_STORAGE_KEYS = [
  'marketeam_drive_folder_id_v1',
  'marketeam_drive_saved_folders_v1',
  'marketeam_drive_brand_subfolders_v1',
];

export function getLocalWorkspaceOwnerUid(): string | null {
  try {
    const explicit = window.localStorage.getItem(STORAGE_KEYS.localOwnerUid)?.trim();
    if (explicit) return explicit;
    // Legacy fallback: detect prior account from the cloud-synced UID marker already present on existing browsers
    const legacySynced = window.localStorage.getItem(STORAGE_KEYS.cloudSyncedUid)?.trim();
    return legacySynced || null;
  } catch {
    return null;
  }
}

export function setLocalWorkspaceOwnerUid(uid: string): void {
  const clean = uid.trim();
  if (!clean) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.localOwnerUid, clean);
  } catch {
    // ignore storage errors
  }
}

export function clearAllLocalWorkspaceData(): void {
  try {
    for (const key of Object.values(STORAGE_KEYS)) {
      window.localStorage.removeItem(key);
    }
    for (const key of DRIVE_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadBrands(): BrandBrain[] {
  const stored = safeRead<BrandBrain[]>(STORAGE_KEYS.brands, []);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  return [createNeutralStarterBrand()];
}

export function saveBrands(brands: BrandBrain[]): void {
  safeWrite(STORAGE_KEYS.brands, brands);
}

export function loadActiveBrandId(brands: BrandBrain[]): string {
  const stored = safeRead<string>(STORAGE_KEYS.activeBrandId, '');
  if (stored && brands.some((b) => b.id === stored)) {
    return stored;
  }
  return brands[0]?.id ?? NEUTRAL_STARTER_BRAND_ID;
}

export function saveActiveBrandId(id: string): void {
  safeWrite(STORAGE_KEYS.activeBrandId, id);
}

const WORKSPACE_ACTIVE_BRANDS_KEY = 'marketeam_ai_workspace_active_brands_v1';

export function loadWorkspaceActiveBrandId(workspaceId: string): string {
  if (!workspaceId) return '';
  const map = safeRead<Record<string, string>>(WORKSPACE_ACTIVE_BRANDS_KEY, {});
  const val = map[workspaceId];
  return typeof val === 'string' ? val : '';
}

export function saveWorkspaceActiveBrandId(workspaceId: string, brandId: string): void {
  if (!workspaceId || !brandId) return;
  const map = safeRead<Record<string, string>>(WORKSPACE_ACTIVE_BRANDS_KEY, {});
  map[workspaceId] = brandId;
  safeWrite(WORKSPACE_ACTIVE_BRANDS_KEY, map);
}

export function loadCampaigns(): CampaignKit[] {
  return safeRead<CampaignKit[]>(STORAGE_KEYS.campaigns, []);
}

export function saveCampaigns(campaigns: CampaignKit[]): void {
  safeWrite(STORAGE_KEYS.campaigns, campaigns.slice(0, 20));
}

export function loadQueue(): ContentQueueItem[] {
  return safeRead<ContentQueueItem[]>(STORAGE_KEYS.queue, []);
}

export function saveQueue(items: ContentQueueItem[]): void {
  safeWrite(STORAGE_KEYS.queue, items);
}

export function loadCalendarsByBrand(): Record<string, ContentCalendarOutput> {
  return safeRead<Record<string, ContentCalendarOutput>>(STORAGE_KEYS.calendars, {});
}

export function saveCalendarsByBrand(map: Record<string, ContentCalendarOutput>): void {
  safeWrite(STORAGE_KEYS.calendars, map);
}

export function loadPerformanceReports(): PerformanceReportRecord[] {
  const stored = safeRead<PerformanceReportRecord[]>(STORAGE_KEYS.performanceReports, []);
  return Array.isArray(stored) ? stored : [];
}

export function savePerformanceReports(reports: PerformanceReportRecord[]): void {
  safeWrite(STORAGE_KEYS.performanceReports, reports.slice(0, 60));
}

export function loadResearchRadarStore(): ResearchRadarStore {
  const fallback = createDefaultResearchRadarStore();
  const stored = safeRead<Partial<ResearchRadarStore> | null>(STORAGE_KEYS.researchRadar, null);
  if (!stored || typeof stored !== 'object') return fallback;
  return {
    playbook:
      stored.playbook && typeof stored.playbook === 'object'
        ? {
            enabled: typeof stored.playbook.enabled === 'boolean' ? stored.playbook.enabled : true,
            updatedAt: typeof stored.playbook.updatedAt === 'string' ? stored.playbook.updatedAt : '',
            rules: Array.isArray(stored.playbook.rules) ? stored.playbook.rules.slice(0, 20) : [],
          }
        : fallback.playbook,
    algorithmByPlatform:
      stored.algorithmByPlatform && typeof stored.algorithmByPlatform === 'object'
        ? stored.algorithmByPlatform
        : {},
    competitorGapByBrand:
      stored.competitorGapByBrand && typeof stored.competitorGapByBrand === 'object'
        ? stored.competitorGapByBrand
        : {},
    audienceVoiceByBrand:
      stored.audienceVoiceByBrand && typeof stored.audienceVoiceByBrand === 'object'
        ? stored.audienceVoiceByBrand
        : {},
  };
}

export function saveResearchRadarStore(store: ResearchRadarStore): void {
  safeWrite(STORAGE_KEYS.researchRadar, store);
}

function sanitizeStoredWebhookConfig(raw: Partial<WebhookConfig> | undefined): WebhookConfig {
  return {
    provider:
      raw?.provider === 'make' ||
      raw?.provider === 'n8n' ||
      raw?.provider === 'zapier' ||
      raw?.provider === 'custom'
        ? raw.provider
        : 'make',
    url: typeof raw?.url === 'string' ? raw.url : '',
    authHeader:
      raw?.authHeader === 'Authorization' ||
      raw?.authHeader === 'X-API-Key' ||
      raw?.authHeader === 'X-Webhook-Secret'
        ? raw.authHeader
        : 'none',
    accountTag: typeof raw?.accountTag === 'string' ? raw.accountTag : '',
  };
}

export function loadWebhookConfig(): WebhookConfig {
  const stored = safeRead<Partial<WebhookConfig>>(STORAGE_KEYS.webhookConfig, {});
  return sanitizeStoredWebhookConfig(stored);
}

export function saveWebhookConfig(config: WebhookConfig): void {
  // Explicitly persist only non-secret fields (never auth tokens)
  safeWrite(STORAGE_KEYS.webhookConfig, {
    provider: config.provider,
    url: config.url,
    authHeader: config.authHeader,
    accountTag: config.accountTag || '',
  });
}

export function loadWebhookProfiles(): WebhookProfilesStore {
  const stored = safeRead<Partial<WebhookProfilesStore> | null>(STORAGE_KEYS.webhookProfiles, null);
  const legacy = loadWebhookConfig();

  if (!stored || typeof stored !== 'object') {
    return {
      shared: legacy,
      byBrand: {},
    };
  }

  const shared = sanitizeStoredWebhookConfig(stored.shared ?? legacy);
  const rawByBrand = stored.byBrand && typeof stored.byBrand === 'object' ? stored.byBrand : {};
  const byBrand: Record<string, BrandWebhookOverride> = {};

  for (const [brandId, entry] of Object.entries(rawByBrand)) {
    if (!entry || typeof entry !== 'object') continue;
    const base = sanitizeStoredWebhookConfig(entry);
    byBrand[brandId] = {
      ...base,
      mode: entry.mode === 'dedicated' ? 'dedicated' : 'shared',
    };
  }

  return { shared, byBrand };
}

export function saveWebhookProfiles(store: WebhookProfilesStore): void {
  // Never store auth tokens — only non-secret routing URLs, providers, headers, and account tags
  const cleanByBrand: Record<string, BrandWebhookOverride> = {};
  for (const [brandId, entry] of Object.entries(store.byBrand)) {
    cleanByBrand[brandId] = {
      mode: entry.mode === 'dedicated' ? 'dedicated' : 'shared',
      provider: entry.provider,
      url: entry.url,
      authHeader: entry.authHeader,
      accountTag: entry.accountTag || '',
    };
  }

  safeWrite(STORAGE_KEYS.webhookProfiles, {
    shared: {
      provider: store.shared.provider,
      url: store.shared.url,
      authHeader: store.shared.authHeader,
      accountTag: store.shared.accountTag || '',
    },
    byBrand: cleanByBrand,
  });
}

export function loadWebhookLogs(): WebhookDispatchLog[] {
  return safeRead<WebhookDispatchLog[]>(STORAGE_KEYS.webhookLogs, []);
}

export function saveWebhookLogs(logs: WebhookDispatchLog[]): void {
  safeWrite(STORAGE_KEYS.webhookLogs, logs.slice(0, 20));
}

export interface WorkspaceBackupSnapshot {
  schemaVersion: 1;
  appName: 'Marketeam' | 'Marketeam AI';
  exportedAt: string;
  brands: BrandBrain[];
  activeBrandId: string;
  campaigns: CampaignKit[];
  queue: ContentQueueItem[];
  calendarsByBrand: Record<string, ContentCalendarOutput>;
  performanceReports?: PerformanceReportRecord[];
  webhookProfiles: WebhookProfilesStore;
}

export function buildWorkspaceBackupSnapshot(current?: {
  brands?: BrandBrain[];
  activeBrandId?: string;
  campaigns?: CampaignKit[];
  queue?: ContentQueueItem[];
  performanceReports?: PerformanceReportRecord[];
}): WorkspaceBackupSnapshot {
  const brands = current?.brands && current.brands.length > 0 ? current.brands : loadBrands();
  const activeBrandId =
    current?.activeBrandId && brands.some((b) => b.id === current.activeBrandId)
      ? current.activeBrandId
      : loadActiveBrandId(brands);
  const campaigns = current?.campaigns ?? loadCampaigns();
  const queue = current?.queue ?? loadQueue();
  const calendarsByBrand = loadCalendarsByBrand();
  const performanceReports = current?.performanceReports ?? loadPerformanceReports();
  const webhookProfiles = loadWebhookProfiles();

  return {
    schemaVersion: 1,
    appName: 'Marketeam',
    exportedAt: new Date().toISOString(),
    brands,
    activeBrandId,
    campaigns,
    queue,
    calendarsByBrand,
    performanceReports,
    webhookProfiles,
  };
}

export function parseWorkspaceBackupFile(rawText: string): WorkspaceBackupSnapshot {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File bukan JSON yang valid.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur file backup tidak dikenali.');
  }

  const obj = parsed as Partial<WorkspaceBackupSnapshot>;
  if (!Array.isArray(obj.brands) || obj.brands.length === 0) {
    throw new Error('File backup tidak berisi data Brand Brain yang valid.');
  }

  const validBrands = obj.brands.filter(
    (b): b is BrandBrain =>
      Boolean(b && typeof b === 'object' && typeof b.id === 'string' && typeof b.brandName === 'string')
  );
  if (validBrands.length === 0) {
    throw new Error('Profil Brand Brain di dalam file backup tidak valid.');
  }

  const activeBrandId =
    typeof obj.activeBrandId === 'string' && validBrands.some((b) => b.id === obj.activeBrandId)
      ? obj.activeBrandId
      : validBrands[0].id;

  const campaigns = Array.isArray(obj.campaigns) ? obj.campaigns.slice(0, 20) : [];
  const queue = Array.isArray(obj.queue) ? obj.queue : [];
  const calendarsByBrand =
    obj.calendarsByBrand && typeof obj.calendarsByBrand === 'object'
      ? (obj.calendarsByBrand as Record<string, ContentCalendarOutput>)
      : {};

  const rawProfiles = obj.webhookProfiles;
  const cleanByBrand: Record<string, BrandWebhookOverride> = {};
  if (rawProfiles?.byBrand && typeof rawProfiles.byBrand === 'object') {
    for (const [brandId, entry] of Object.entries(rawProfiles.byBrand)) {
      if (!entry || typeof entry !== 'object') continue;
      cleanByBrand[brandId] = {
        ...sanitizeStoredWebhookConfig(entry),
        mode: entry.mode === 'dedicated' ? 'dedicated' : 'shared',
      };
    }
  }

  const webhookProfiles: WebhookProfilesStore = {
    shared: sanitizeStoredWebhookConfig(rawProfiles?.shared),
    byBrand: cleanByBrand,
  };

  const performanceReports = Array.isArray(obj.performanceReports)
    ? (obj.performanceReports as PerformanceReportRecord[]).slice(0, 60)
    : [];

  return {
    schemaVersion: 1,
    appName: 'Marketeam',
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    brands: validBrands,
    activeBrandId,
    campaigns,
    queue,
    calendarsByBrand,
    performanceReports,
    webhookProfiles,
  };
}

export function restoreWorkspaceBackupSnapshot(snapshot: WorkspaceBackupSnapshot): void {
  saveBrands(snapshot.brands);
  saveActiveBrandId(snapshot.activeBrandId);
  saveCampaigns(snapshot.campaigns);
  saveQueue(snapshot.queue);
  saveCalendarsByBrand(snapshot.calendarsByBrand);
  if (Array.isArray(snapshot.performanceReports)) {
    savePerformanceReports(snapshot.performanceReports);
  }
  saveWebhookProfiles(snapshot.webhookProfiles);
}
