import {
  BRAND_BRAIN_PRESETS,
  type BrandBrain,
  type BrandWebhookOverride,
  type CampaignKit,
  type ContentCalendarOutput,
  type ContentQueueItem,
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
  webhookConfig: 'marketeam_ai_webhook_config_v1',
  webhookProfiles: 'marketeam_ai_webhook_profiles_v2',
  webhookLogs: 'marketeam_ai_webhook_logs_v1',
};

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
  return BRAND_BRAIN_PRESETS;
}

export function saveBrands(brands: BrandBrain[]): void {
  safeWrite(STORAGE_KEYS.brands, brands);
}

export function loadActiveBrandId(brands: BrandBrain[]): string {
  const stored = safeRead<string>(STORAGE_KEYS.activeBrandId, '');
  if (stored && brands.some((b) => b.id === stored)) {
    return stored;
  }
  return brands[0]?.id ?? BRAND_BRAIN_PRESETS[0].id;
}

export function saveActiveBrandId(id: string): void {
  safeWrite(STORAGE_KEYS.activeBrandId, id);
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
