import { onAuthStateChanged, type User } from 'firebase/auth';
import { AlertTriangle, Briefcase, Download, Loader2, Lock, RefreshCw, X } from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TopNav, type CloudSyncStatus, type WorkspaceTab } from './components/TopNav';
import { useAutoPublishScheduler } from './hooks/useAutoPublishScheduler';
import { useAutoRotateSupport } from './hooks/useAutoRotateSupport';
import { lazyWithRetry } from './lib/lazyWithRetry';

const AnalystView = lazyWithRetry(() =>
  import('./components/AnalystView').then((m) => ({ default: m.AnalystView }))
);
const BlueprintView = lazyWithRetry(() =>
  import('./components/BlueprintView').then((m) => ({ default: m.BlueprintView }))
);
const BrandBrainView = lazyWithRetry(() =>
  import('./components/BrandBrainView').then((m) => ({ default: m.BrandBrainView }))
);
const CampaignStudioView = lazyWithRetry(() =>
  import('./components/CampaignStudioView').then((m) => ({ default: m.CampaignStudioView }))
);
const ContentQueueView = lazyWithRetry(() =>
  import('./components/ContentQueueView').then((m) => ({ default: m.ContentQueueView }))
);
const GuideView = lazyWithRetry(() =>
  import('./components/GuideView').then((m) => ({ default: m.GuideView }))
);
const ResearchRadarView = lazyWithRetry(() =>
  import('./components/ResearchRadarView').then((m) => ({ default: m.ResearchRadarView }))
);
const SaasAdminView = lazyWithRetry(() =>
  import('./components/SaasAdminView').then((m) => ({ default: m.SaasAdminView }))
);
const SeoStudioView = lazyWithRetry(() =>
  import('./components/SeoStudioView').then((m) => ({ default: m.SeoStudioView }))
);
const SubscriptionUpgradeModal = lazyWithRetry(() =>
  import('./components/SubscriptionUpgradeModal').then((m) => ({
    default: m.SubscriptionUpgradeModal,
  }))
);
const TeamWorkspaceModal = lazyWithRetry(() =>
  import('./components/TeamWorkspaceModal').then((m) => ({ default: m.TeamWorkspaceModal }))
);
const TeleprompterRemoteScannerModal = lazyWithRetry(() =>
  import('./components/TeleprompterRemoteScannerModal').then((m) => ({
    default: m.TeleprompterRemoteScannerModal,
  }))
);
const TeleprompterRemoteView = lazyWithRetry(() =>
  import('./components/TeleprompterRemoteView').then((m) => ({
    default: m.TeleprompterRemoteView,
  }))
);
const MobileHandoffView = lazyWithRetry(() =>
  import('./components/MobileHandoffView').then((m) => ({
    default: m.MobileHandoffView,
  }))
);
import { WelcomeGateView } from './components/WelcomeGateView';

function WorkspaceTabFallback() {
  return (
    <div className="w-full py-20 flex flex-col items-center justify-center gap-2.5 text-[#475569]">
      <Loader2 className="w-6 h-6 animate-spin text-[#E87D1E]" />
      <span className="text-xs font-semibold text-[#162A47]">Memuat ruang kerja...</span>
    </div>
  );
}
import {
  requestCancelCloudWebhookSchedule,
  setActiveAlgorithmRulesForApi,
  setActiveBillingWorkspaceId,
  subscribeApiRetryStatus,
  subscribeSubscriptionLimitEvents,
  type ApiRetryStatus,
} from './lib/apiClient';
import {
  ensureUserSubscriptionInitialized,
  subscribeSaasBillingConfig,
  subscribeUserSubscription,
} from './lib/subscriptionSync';
import {
  parseRemoteParamsFromSearch,
  type ParsedRemoteTarget,
} from './lib/teleprompterRemote';
import {
  parseMobileHandoffParams,
  type ParsedMobileHandoffTarget,
} from './lib/mobileHandoff';
import {
  clearKnownCloudTimestamps,
  deleteCloudBrand,
  deleteCloudPerformanceReport,
  deleteCloudQueueItem,
  deleteCloudQueueItems,
  ensureCloudWorkspaceInitialized,
  fetchCloudWebhookProfiles,
  insertCloudQueueItemsIfMissing,
  patchCloudQueueVisualDraft,
  runCloudSyncSelfVerification,
  saveCloudAlgorithmPlaybook,
  saveCloudDriveFolderId,
  saveCloudQueueSnapshot,
  saveCloudWebhookLogs,
  saveCloudWebhookProfiles,
  saveCloudWorkspaceMeta,
  submitCloudQueueItemReview,
  subscribeCloudWorkspace,
  syncCloudQueueItemUpdate,
  updateCloudBrandAsEditor,
  uploadBundleItemsToCloud,
  upsertCloudBrand,
  upsertCloudCalendar,
  upsertCloudCampaign,
  upsertCloudPerformanceReport,
  upsertCloudQueueItem,
  upsertCloudQueueItems,
  upsertCloudResearchReport,
  type CloudSyncVerificationReport,
  type LocalWorkspaceBundle,
} from './lib/cloudSync';
import { isTransientFirestoreOfflineError } from './lib/firebase';
import { exportJsonFile } from './lib/exporters';
import {
  buildFeedKreatifBrandBrain,
  buildFeedKreatifStarterCarousels,
  FEEDKREATIF_BRAND_ID,
  FEEDKREATIF_STARTER_QUEUE_IDS,
} from './lib/feedKreatifStarterKit';
import {
  applyGarvinoesResearchUpgrade,
  buildGarvinoesBrandBrain,
  buildGarvinoesStarterQueueItems,
  GARVINOES_BRAND_ID,
  GARVINOES_STARTER_QUEUE_IDS,
  needsGarvinoesResearchUpgrade,
} from './lib/garvinoesStarterKit';
import {
  applyMarketeamEcosystemUpgrade,
  buildMarketeamBrandBrain,
  buildMarketeamStarterCarousels,
  MARKETEAM_BRAND_ID,
  MARKETEAM_STARTER_QUEUE_IDS,
  needsMarketeamEcosystemUpgrade,
} from './lib/marketeamStarterKit';
import {
  applyObeeAcademyVisualUpgrade,
  buildObeeAcademyAuditMediaB2bQueue,
  buildObeeAcademyAuditPart2Queue,
  buildObeeAcademyAuditRecommendedQueue,
  buildObeeAcademyBrandBrain,
  isDeprecatedObeeRebrandQueueItem,
  needsObeeAcademyVisualUpgrade,
  OBEE_ACADEMY_BRAND_ID,
  OBEE_ACADEMY_STARTER_QUEUE_IDS,
  sanitizeObeeAcademyQueueItem,
} from './lib/obeeAcademyStarterKit';
import {
  applyBuktiIndonesiaUpgrade,
  buildBuktiIndonesiaBrandBrain,
  buildBuktiIndonesiaStarterQueue,
  BUKTI_INDONESIA_STARTER_QUEUE_IDS,
  isBuktiIndonesiaBrand,
  needsBuktiIndonesiaUpgrade,
} from './lib/buktiIndonesiaStarterKit';
import {
  applyKaidahKerjaUpgrade,
  buildKaidahKerjaBrandBrain,
  buildKaidahKerjaReelsPerkenalanItem,
  buildKaidahKerjaStarterQueue,
  isKaidahKerjaBrand,
  KAIDAH_KERJA_REELS_PERKENALAN_ID,
  KAIDAH_KERJA_STARTER_QUEUE_IDS,
  needsKaidahKerjaUpgrade,
  upgradeKaidahKerjaVisualDraft,
  type KaidahKerjaLogoVariant,
} from './lib/kaidahKerjaStarterKit';
import {
  applyLaluMahendraUpgrade,
  buildLaluMahendraMjcAwardCollabItem,
  buildLaluMahendraStarterQueue,
  isLaluMahendraBrand,
  needsLaluMahendraUpgrade,
  patchLaluMahendraOperationalWording,
  upgradeLaluMahendraCarousel5Draft,
  upgradeLaluMahendraReels1Draft,
} from './lib/laluMahendraStarterKit';
import { auth } from './lib/firebase';
import {
  acceptWorkspaceInvite,
  inviteTeamMember,
  isInviteExpired,
  isValidInviteTokenId,
  leaveSharedWorkspace,
  lookupWorkspaceInviteById,
  revokeTeamMemberAccess,
  saveWorkspaceDisplayName,
  subscribeIncomingTeamMemberships,
  subscribeOwnedTeamMemberships,
  updateTeamMemberBrandAccess,
  updateTeamMemberRole,
  type BrandAccessScope,
  type TeamRole,
  type WorkspaceMembership,
  type WorkspaceRole,
} from './lib/teamSync';
import {
  consumeGoogleRedirectResult,
  parseGoogleAuthError,
  resolveUserIdentity,
  signInForCloudSync,
  signInForCloudSyncRedirect,
  signOutGoogleDrive,
  type GoogleAuthErrorDetail,
} from './lib/googleDriveAuth';
import {
  buildWorkspaceBackupSnapshot,
  clearAllLocalWorkspaceData,
  getLocalWorkspaceOwnerUid,
  loadActiveBrandId,
  loadBrands,
  loadCalendarsByBrand,
  loadCampaigns,
  loadPerformanceReports,
  loadQueue,
  loadResearchRadarStore,
  loadWebhookLogs,
  loadWebhookProfiles,
  loadWorkspaceActiveBrandId,
  restoreWorkspaceBackupSnapshot,
  saveActiveBrandId,
  saveBrands,
  saveCalendarsByBrand,
  saveCampaigns,
  savePerformanceReports,
  saveQueue,
  saveResearchRadarStore,
  saveWebhookLogs,
  saveWebhookProfiles,
  saveWorkspaceActiveBrandId,
  setLocalWorkspaceOwnerUid,
  type WorkspaceBackupSnapshot,
} from './lib/storage';
import {
  buildBrandResearchMemory,
  createDefaultResearchRadarStore,
  createNeutralStarterBrand,
  extractActiveAlgorithmRuleStrings,
  type ActiveAlgorithmPlaybook,
  type AlgorithmRadarOutput,
  type AlgorithmRadarPlatform,
  type ApprovalState,
  type AudienceVoiceOutput,
  type BrandBrain,
  type CampaignKit,
  type CompetitorGapOutput,
  type ContentCalendarOutput,
  type ContentQueueItem,
  type PerformanceReportRecord,
  type QueueVisualDraft,
  type ResearchRadarStore,
  type WebhookDispatchLog,
  type WebhookProfilesStore,
} from './shared/marketingTypes';
import {
  DEFAULT_SAAS_BILLING_CONFIG,
  evaluateSubscriptionAccess,
  getPlanDisplayName,
  isSuperAdminEmail,
  type SaasBillingConfig,
  type UserSubscriptionRecord,
} from './shared/saasTypes';

function formatCloudErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (raw.includes('auth/popup-blocked')) {
    return 'Popup login diblokir browser. Izinkan popup lalu coba lagi.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'Domain aplikasi belum terdaftar di Firebase Authorized Domains.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    let hint = '';
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        operationType?: string;
        path?: string;
        authInfo?: { email?: string | null; emailVerified?: boolean | null };
      };
      const op = parsed.operationType ? parsed.operationType.toUpperCase() : '';
      const shortPath = parsed.path ? parsed.path.split('/').slice(-2).join('/') : '';
      const hasEmail = Boolean(parsed.authInfo?.email);
      const diagMatch = typeof parsed.error === 'string' ? parsed.error.match(/\[([a-z0-9,-]+)\]/i) : null;
      const diagTag = diagMatch ? diagMatch[1] : '';
      if (op || shortPath || diagTag) {
        hint = ` (${[op, shortPath, diagTag, hasEmail ? '' : 'tanpa-email'].filter(Boolean).join(' · ')})`;
      }
    } catch {
      // ignore non-JSON error messages
    }
    return `Akses Cloud Sync ditolak${hint}. Pastikan email akun Google terverifikasi lalu masuk ulang.`;
  }
  if (raw.includes('resource-exhausted') || raw.includes('Quota exceeded')) {
    return 'Kuota harian Firestore sedang penuh. Coba lagi setelah reset kuota harian atau upgrade paket database.';
  }
  if (raw.includes('invalid-argument') || raw.includes('exceeds the maximum allowed size')) {
    return 'Ukuran data terlalu besar untuk disimpan sekaligus ke Cloud. Kurangi teks/lampiran lalu coba simpan lagi.';
  }
  if (raw.includes('unavailable') || raw.includes('offline')) {
    return 'Perangkat sedang offline. Perubahan tetap aman secara lokal dan akan tersinkronisasi saat online.';
  }
  return 'Gagal menyinkronkan ke Cloud. Coba klik Sinkronkan Ulang.';
}

export default function App() {
  useAutoRotateSupport();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('brand');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [brands, setBrands] = useState<BrandBrain[]>(() => loadBrands());
  const [activeBrandId, setActiveBrandId] = useState<string>(() =>
    loadActiveBrandId(loadBrands())
  );
  const [campaigns, setCampaigns] = useState<CampaignKit[]>(() => loadCampaigns());
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(
    () => loadCampaigns()[0]?.id ?? null
  );
  const [queueItems, setQueueItems] = useState<ContentQueueItem[]>(() => loadQueue());
  const queueItemsRef = useRef<ContentQueueItem[]>(queueItems);
  queueItemsRef.current = queueItems;
  const [calendarsByBrand, setCalendarsByBrand] = useState<Record<string, ContentCalendarOutput>>(
    () => loadCalendarsByBrand()
  );
  const [performanceReports, setPerformanceReports] = useState<PerformanceReportRecord[]>(() =>
    loadPerformanceReports()
  );
  const [researchRadarStore, setResearchRadarStore] = useState<ResearchRadarStore>(() =>
    loadResearchRadarStore()
  );
  const [webhookProfiles, setWebhookProfiles] = useState<WebhookProfilesStore>(() =>
    loadWebhookProfiles()
  );
  const [webhookLogs, setWebhookLogs] = useState<WebhookDispatchLog[]>(() => loadWebhookLogs());
  const [webhookSyncStatus, setWebhookSyncStatus] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [webhookSyncError, setWebhookSyncError] = useState<string | null>(null);
  const [webhookLastSyncedAt, setWebhookLastSyncedAt] = useState<string | null>(null);
  // Auth tokens per scope ('__shared__' or brandId) kept strictly in React session memory
  const [authTokensByScope, setAuthTokensByScope] = useState<Record<string, string>>({});
  const [pendingSeoQueueItemId, setPendingSeoQueueItemId] = useState<string | null>(null);
  const [pendingQueueVisualItemId, setPendingQueueVisualItemId] = useState<string | null>(null);
  const [pendingAnalystLabMode, setPendingAnalystLabMode] = useState<
    'paid' | 'organic' | 'poster' | 'brand-consistency' | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [apiRetryNotice, setApiRetryNotice] = useState<ApiRetryStatus | null>(null);

  useEffect(() => {
    return subscribeApiRetryStatus(setApiRetryNotice);
  }, []);

  // Real-time Cross-Device Cloud Sync & Shared Team Workspace State
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authResolved, setAuthResolved] = useState<boolean>(false);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('signed-out');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudDomainIssue, setCloudDomainIssue] = useState<GoogleAuthErrorDetail | null>(null);
  const [popupHelpNeeded, setPopupHelpNeeded] = useState(false);
  const [isCloudBusy, setIsCloudBusy] = useState(false);
  const [cloudReconnectNonce, setCloudReconnectNonce] = useState(0);
  const offlineReconnectAttemptsRef = useRef(0);

  // SaaS Subscription, Credits & Super Admin Billing State
  const [userSubscription, setUserSubscription] = useState<UserSubscriptionRecord | null>(null);
  const [ownSubscription, setOwnSubscription] = useState<UserSubscriptionRecord | null>(null);
  const [billingConfig, setBillingConfig] = useState<SaasBillingConfig>(DEFAULT_SAAS_BILLING_CONFIG);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeModalReason, setUpgradeModalReason] = useState<string | null>(null);

  // Team & Shared Workspace RBAC State
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [ownWorkspaceName, setOwnWorkspaceName] = useState<string>('Workspace Studio Saya');
  const [ownedMembers, setOwnedMembers] = useState<WorkspaceMembership[]>([]);
  const [incomingMemberships, setIncomingMemberships] = useState<WorkspaceMembership[]>([]);
  const [urlPendingInvite, setUrlPendingInvite] = useState<WorkspaceMembership | null>(null);
  const [inviteResolveError, setInviteResolveError] = useState<string | null>(null);
  const [pendingInviteTokenId, setPendingInviteTokenId] = useState<string | null>(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('invite')?.trim() || '';
      if (isValidInviteTokenId(fromUrl)) {
        window.sessionStorage.setItem('marketeam_pending_invite_id', fromUrl);
        window.localStorage.setItem(
          'marketeam_pending_invite_backup_v1',
          JSON.stringify({ id: fromUrl, savedAt: Date.now() })
        );
        return fromUrl;
      }
      const fromSession = window.sessionStorage.getItem('marketeam_pending_invite_id')?.trim() || '';
      if (isValidInviteTokenId(fromSession)) return fromSession;
      const rawBackup = window.localStorage.getItem('marketeam_pending_invite_backup_v1');
      if (rawBackup) {
        const parsed = JSON.parse(rawBackup) as { id?: string; savedAt?: number };
        const ageMs = Date.now() - Number(parsed?.savedAt || 0);
        if (parsed?.id && isValidInviteTokenId(parsed.id) && ageMs >= 0 && ageMs < 2 * 60 * 60 * 1000) {
          return parsed.id;
        }
        window.localStorage.removeItem('marketeam_pending_invite_backup_v1');
      }
      return null;
    } catch {
      return null;
    }
  });
  const [pendingWorkspaceId, setPendingWorkspaceId] = useState<string | null>(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('workspace')?.trim() || '';
      if (/^[a-zA-Z0-9_-]{8,128}$/.test(fromUrl)) {
        window.sessionStorage.setItem('marketeam_pending_workspace_id', fromUrl);
        window.localStorage.setItem(
          'marketeam_pending_workspace_backup_v1',
          JSON.stringify({ id: fromUrl, savedAt: Date.now() })
        );
        return fromUrl;
      }
      const fromSession =
        window.sessionStorage.getItem('marketeam_pending_workspace_id')?.trim() || '';
      if (/^[a-zA-Z0-9_-]{8,128}$/.test(fromSession)) return fromSession;
      const rawBackup = window.localStorage.getItem('marketeam_pending_workspace_backup_v1');
      if (rawBackup) {
        const parsed = JSON.parse(rawBackup) as { id?: string; savedAt?: number };
        const ageMs = Date.now() - Number(parsed?.savedAt || 0);
        if (
          parsed?.id &&
          /^[a-zA-Z0-9_-]{8,128}$/.test(parsed.id) &&
          ageMs >= 0 &&
          ageMs < 2 * 60 * 60 * 1000
        ) {
          return parsed.id;
        }
        window.localStorage.removeItem('marketeam_pending_workspace_backup_v1');
      }
      return null;
    } catch {
      return null;
    }
  });
  const [incomingLoaded, setIncomingLoaded] = useState(false);
  const [workspaceIsSuperAdminOwned, setWorkspaceIsSuperAdminOwned] = useState(false);
  const [explicitOwnWorkspace, setExplicitOwnWorkspace] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const autoPromptedInviteRef = useRef<string | null>(null);
  const [remoteScannerOpen, setRemoteScannerOpen] = useState(false);
  const [remoteTarget, setRemoteTarget] = useState<ParsedRemoteTarget | null>(() => {
    try {
      return parseRemoteParamsFromSearch(window.location.search);
    } catch {
      return null;
    }
  });
  const [remoteRouteActive, setRemoteRouteActive] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return Boolean(
        parseRemoteParamsFromSearch(window.location.search) || params.get('remote') === '1'
      );
    } catch {
      return false;
    }
  });
  const [handoffTarget, setHandoffTarget] = useState<ParsedMobileHandoffTarget | null>(() => {
    try {
      return parseMobileHandoffParams(window.location.search);
    } catch {
      return null;
    }
  });

  const cloudIdentity = resolveUserIdentity(cloudUser);
  const mergedIncomingMemberships = (() => {
    if (!urlPendingInvite) return incomingMemberships;
    if (cloudUser && urlPendingInvite.ownerId === cloudUser.uid) return incomingMemberships;
    if (incomingMemberships.some((m) => m.id === urlPendingInvite.id)) return incomingMemberships;
    return [urlPendingInvite, ...incomingMemberships];
  })();

  const effectiveWorkspaceId =
    cloudUser && activeWorkspaceId && activeWorkspaceId !== cloudUser.uid
      ? activeWorkspaceId
      : cloudUser?.uid ?? null;

  const activeSharedMembership =
    cloudUser && effectiveWorkspaceId && effectiveWorkspaceId !== cloudUser.uid
      ? mergedIncomingMemberships.find(
          (m) => m.workspaceId === effectiveWorkspaceId && m.status === 'active'
        ) ?? null
      : null;

  const isOwnWorkspace = !activeSharedMembership;
  const activeWorkspaceRole: WorkspaceRole = activeSharedMembership
    ? activeSharedMembership.role
    : 'owner';
  const pendingInvites = mergedIncomingMemberships.filter((m) => m.status === 'pending');
  const hasTeamAffiliation = mergedIncomingMemberships.some(
    (m) => m.status === 'active' || (m.status === 'pending' && !isInviteExpired(m))
  );

  const isSuperAdmin = Boolean(
    cloudUser && cloudIdentity.isVerified && isSuperAdminEmail(cloudIdentity.email)
  );
  const hasOwnPaidPlan = Boolean(
    ownSubscription && ownSubscription.planId !== 'trial' && ownSubscription.status === 'active'
  );
  // Pure Team Assistant: registered in workspaceMemberships without their own paid SaaS plan.
  // Strictly sandboxed so they can ONLY operate inside assigned team workspace(s).
  const isPureTeamAssistant = Boolean(
    cloudUser && cloudIdentity.isVerified && !isSuperAdmin && hasTeamAffiliation && !hasOwnPaidPlan
  );
  const isAssistantOutsideAssignedWorkspace = Boolean(isPureTeamAssistant && isOwnWorkspace);

  // Seat-Follows-Owner: assistants working inside a Super Admin workspace inherit unlimited access
  const isEffectiveUnlimited = isSuperAdmin || (!isOwnWorkspace && workspaceIsSuperAdminOwned);
  const subscriptionAccess = evaluateSubscriptionAccess(userSubscription, isEffectiveUnlimited);
  const isSubscriptionLocked = Boolean(
    cloudUser &&
      !isEffectiveUnlimited &&
      (isOwnWorkspace ? subscriptionAccess.isLocked : Boolean(userSubscription) && subscriptionAccess.isLocked)
  );
  const effectiveWorkspaceRole: WorkspaceRole =
    isSubscriptionLocked || isAssistantOutsideAssignedWorkspace ? 'viewer' : activeWorkspaceRole;

  function openUpgradeModal(reason?: string) {
    if (isPureTeamAssistant) return;
    setUpgradeModalReason(reason?.trim() ? reason.trim() : null);
    setUpgradeModalOpen(true);
  }

  const debouncedTimersRef = useRef<
    Map<string, { timerId: number; run: () => Promise<void> }>
  >(new Map());
  const pendingQueueUpdatesRef = useRef<
    Map<string, { item: ContentQueueItem; token: number; expiresAt: number }>
  >(new Map());
  const pendingQueueTokenRef = useRef<number>(0);
  const lastSyncedQueueItemRef = useRef<Map<string, ContentQueueItem>>(new Map());
  const cloudQueueHydratedRef = useRef(false);
  const [cloudQueueHydrated, setCloudQueueHydrated] = useState(false);
  const [swUpdateHandler, setSwUpdateHandler] = useState<
    ((reloadPage?: boolean) => Promise<void>) | null
  >(null);
  const [isApplyingSwUpdate, setIsApplyingSwUpdate] = useState(false);
  const skipClientTrialBootstrapRef = useRef<boolean>(false);
  const isSuperAdminRef = useRef<boolean>(isSuperAdmin);
  skipClientTrialBootstrapRef.current =
    isPureTeamAssistant || (!isSuperAdmin && hasTeamAffiliation && !explicitOwnWorkspace);
  isSuperAdminRef.current = isSuperAdmin;
  const kaidahSyncInFlightRef = useRef<string | null>(null);
  const obeeAuditSyncInFlightRef = useRef<string | null>(null);
  const obeeAuditPart2SyncInFlightRef = useRef<string | null>(null);
  const obeeAudit1GarvinoesSyncInFlightRef = useRef<string | null>(null);
  const obeeAuditMediaB2bSyncInFlightRef = useRef<string | null>(null);
  const obeeAudit7MjcPhotoSyncInFlightRef = useRef<string | null>(null);
  const laluMjcAwardCollabSyncInFlightRef = useRef<string | null>(null);
  const pendingBrandUpsertsRef = useRef<
    Map<string, { brand: BrandBrain; token: number; expiresAt: number }>
  >(new Map());
  const pendingBrandTokenRef = useRef<number>(0);
  const pendingCloudActiveBrandRef = useRef<string | null>(null);

  useEffect(() => {
    const handleSwUpdateAvailable = (event: Event) => {
      const customEvent = event as CustomEvent<{
        updateSW?: (reloadPage?: boolean) => Promise<void>;
      }>;
      if (typeof customEvent.detail?.updateSW === 'function') {
        setSwUpdateHandler(() => customEvent.detail.updateSW!);
      }
    };
    window.addEventListener('marketeam-sw-update-available', handleSwUpdateAvailable);
    return () => {
      window.removeEventListener('marketeam-sw-update-available', handleSwUpdateAvailable);
    };
  }, []);
  const latestBundleRef = useRef<LocalWorkspaceBundle>({
    brands,
    activeBrandId,
    campaigns,
    queue: queueItems,
    calendarsByBrand,
    performanceReports,
    webhookProfiles,
    webhookLogs,
  });

  latestBundleRef.current = {
    brands,
    activeBrandId,
    campaigns,
    queue: queueItems,
    calendarsByBrand,
    performanceReports,
    webhookProfiles,
    webhookLogs,
  };

  // Per-brand isolation for assistants assigned to specific Brand Brains
  const isBrandRestrictedAssistant = Boolean(
    !isOwnWorkspace &&
      activeSharedMembership &&
      activeSharedMembership.brandAccessScope === 'selected'
  );
  const allowedBrandIdSet = useMemo(() => {
    if (!isBrandRestrictedAssistant || !activeSharedMembership) return null;
    return new Set(activeSharedMembership.allowedBrandIds ?? []);
  }, [isBrandRestrictedAssistant, activeSharedMembership]);

  const visibleBrands = useMemo(() => {
    if (!allowedBrandIdSet) return brands;
    return brands.filter((b) => allowedBrandIdSet.has(b.id));
  }, [brands, allowedBrandIdSet]);

  const allowedBrandNames = useMemo(() => {
    if (!allowedBrandIdSet) return undefined;
    return visibleBrands.map((b) => b.brandName);
  }, [allowedBrandIdSet, visibleBrands]);

  const allowedBrandNameLowerSet = useMemo(() => {
    if (!allowedBrandIdSet) return null;
    return new Set(visibleBrands.map((b) => b.brandName.trim().toLowerCase()));
  }, [allowedBrandIdSet, visibleBrands]);

  const visibleQueueItems = useMemo(() => {
    if (!allowedBrandNameLowerSet) return queueItems;
    return queueItems.filter((item) =>
      allowedBrandNameLowerSet.has(item.brandName.trim().toLowerCase())
    );
  }, [queueItems, allowedBrandNameLowerSet]);

  const visibleCampaigns = useMemo(() => {
    if (!allowedBrandIdSet || !allowedBrandNameLowerSet) return campaigns;
    return campaigns.filter(
      (c) =>
        allowedBrandIdSet.has(c.brandId) ||
        allowedBrandNameLowerSet.has(c.brandName.trim().toLowerCase())
    );
  }, [campaigns, allowedBrandIdSet, allowedBrandNameLowerSet]);

  const visibleCalendarsByBrand = useMemo(() => {
    if (!allowedBrandIdSet) return calendarsByBrand;
    const scoped: Record<string, ContentCalendarOutput> = {};
    for (const [bId, cal] of Object.entries(calendarsByBrand)) {
      if (allowedBrandIdSet.has(bId)) {
        scoped[bId] = cal;
      }
    }
    return scoped;
  }, [calendarsByBrand, allowedBrandIdSet]);

  const visiblePerformanceReports = useMemo(() => {
    if (!allowedBrandIdSet || !allowedBrandNameLowerSet) return performanceReports;
    return performanceReports.filter(
      (r) =>
        allowedBrandIdSet.has(r.brandId) ||
        allowedBrandNameLowerSet.has(r.brandName.trim().toLowerCase())
    );
  }, [performanceReports, allowedBrandIdSet, allowedBrandNameLowerSet]);

  const isAssistantWithoutAssignedBrands = Boolean(
    isBrandRestrictedAssistant &&
      visibleBrands.length === 0 &&
      (cloudStatus === 'synced' || (activeSharedMembership?.allowedBrandIds?.length ?? 0) === 0)
  );

  const activeBrand =
    visibleBrands.find((b) => b.id === activeBrandId) ?? visibleBrands[0] ?? brands[0];

  // Auto-select the first allowed brand whenever a restricted assistant's current activeBrandId is outside their assigned scope
  useEffect(() => {
    if (!isBrandRestrictedAssistant || visibleBrands.length === 0) return;
    if (!visibleBrands.some((b) => b.id === activeBrandId)) {
      setActiveBrandId(visibleBrands[0].id);
    }
  }, [isBrandRestrictedAssistant, visibleBrands, activeBrandId]);

  const previousSignedInUidRef = useRef<string | null>(null);

  function resetWorkspaceMemoryToClean(ownerDisplayName?: string) {
    const starter = createNeutralStarterBrand(ownerDisplayName);
    const emptyWebhooks: WebhookProfilesStore = {
      shared: { provider: 'make', url: '', authHeader: 'none', accountTag: '' },
      byBrand: {},
    };
    setBrands([starter]);
    setActiveBrandId(starter.id);
    setCampaigns([]);
    setActiveCampaignId(null);
    queueItemsRef.current = [];
    setQueueItems([]);
    setCalendarsByBrand({});
    setPerformanceReports([]);
    setResearchRadarStore(createDefaultResearchRadarStore());
    setWebhookProfiles(emptyWebhooks);
    setWebhookLogs([]);
    setWebhookSyncStatus('idle');
    setWebhookSyncError(null);
    setWebhookLastSyncedAt(null);
    setAuthTokensByScope({});
    latestBundleRef.current = {
      brands: [starter],
      activeBrandId: starter.id,
      campaigns: [],
      queue: [],
      calendarsByBrand: {},
      performanceReports: [],
      webhookProfiles: emptyWebhooks,
      webhookLogs: [],
    };
  }

  // Mirror workspace collections to localStorage ONLY when viewing the authenticated user's own
  // synced workspace, stamped with their UID so data can never bleed into another account on this browser.
  const canMirrorOwnLocalCache = Boolean(cloudUser && isOwnWorkspace && cloudStatus === 'synced');

  useEffect(() => {
    if (canMirrorOwnLocalCache && cloudUser) {
      setLocalWorkspaceOwnerUid(cloudUser.uid);
      saveBrands(brands);
    }
  }, [brands, canMirrorOwnLocalCache, cloudUser]);

  useEffect(() => {
    if (canMirrorOwnLocalCache) saveActiveBrandId(activeBrandId);
    const wsKey = effectiveWorkspaceId || 'local';
    if (activeBrandId && cloudUser) {
      saveWorkspaceActiveBrandId(wsKey, activeBrandId);
    }
  }, [activeBrandId, effectiveWorkspaceId, canMirrorOwnLocalCache, cloudUser]);

  useEffect(() => {
    if (canMirrorOwnLocalCache) saveCampaigns(campaigns);
  }, [campaigns, canMirrorOwnLocalCache]);

  useEffect(() => {
    if (canMirrorOwnLocalCache) saveQueue(queueItems);
  }, [queueItems, canMirrorOwnLocalCache]);

  useEffect(() => {
    if (canMirrorOwnLocalCache) saveCalendarsByBrand(calendarsByBrand);
  }, [calendarsByBrand, canMirrorOwnLocalCache]);

  useEffect(() => {
    if (canMirrorOwnLocalCache) savePerformanceReports(performanceReports);
  }, [performanceReports, canMirrorOwnLocalCache]);

  const activeAlgorithmRuleStrings = useMemo(
    () => extractActiveAlgorithmRuleStrings(researchRadarStore.playbook),
    [researchRadarStore.playbook]
  );

  useEffect(() => {
    setActiveAlgorithmRulesForApi(activeAlgorithmRuleStrings);
  }, [activeAlgorithmRuleStrings]);

  useEffect(() => {
    if (canMirrorOwnLocalCache) saveResearchRadarStore(researchRadarStore);
  }, [researchRadarStore, canMirrorOwnLocalCache]);

  useEffect(() => {
    if (canMirrorOwnLocalCache) saveWebhookProfiles(webhookProfiles);
  }, [webhookProfiles, canMirrorOwnLocalCache]);

  useEffect(() => {
    if (canMirrorOwnLocalCache) saveWebhookLogs(webhookLogs);
  }, [webhookLogs, canMirrorOwnLocalCache]);

  function clearDebouncedTimers() {
    for (const entry of debouncedTimersRef.current.values()) {
      window.clearTimeout(entry.timerId);
    }
    debouncedTimersRef.current.clear();
  }

  function flushDebouncedCloudWrites() {
    void flushDebouncedCloudWritesAsync();
  }

  async function flushDebouncedCloudWritesAsync(): Promise<void> {
    if (debouncedTimersRef.current.size === 0) return;
    const pendingEntries = Array.from(debouncedTimersRef.current.entries());
    debouncedTimersRef.current.clear();
    await Promise.allSettled(
      pendingEntries.map(async ([, entry]) => {
        window.clearTimeout(entry.timerId);
        try {
          await entry.run();
        } catch (err) {
          console.error('Cloud sync flush write error:', err);
        }
      })
    );
  }

  function markCloudSyncedIfIdle() {
    if (
      debouncedTimersRef.current.size === 0 &&
      pendingQueueUpdatesRef.current.size === 0 &&
      pendingBrandUpsertsRef.current.size === 0
    ) {
      setCloudStatus('synced');
      setCloudError(null);
    }
  }

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushDebouncedCloudWrites();
      }
    };
    const handlePageHide = () => {
      flushDebouncedCloudWrites();
    };
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const hasPendingWrites =
        debouncedTimersRef.current.size > 0 ||
        pendingQueueUpdatesRef.current.size > 0 ||
        pendingBrandUpsertsRef.current.size > 0;
      flushDebouncedCloudWrites();
      if (hasPendingWrites) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  function scheduleDebouncedCloudWrite(key: string, fn: () => Promise<void>, delayMs = 450) {
    const existing = debouncedTimersRef.current.get(key);
    if (existing) {
      window.clearTimeout(existing.timerId);
    }
    if (cloudUser && cloudIdentity.isVerified) {
      setCloudStatus('syncing');
    }
    const timerId = window.setTimeout(() => {
      debouncedTimersRef.current.delete(key);
      void fn().catch((err) => {
        console.error('Cloud sync debounced write error:', err);
        setCloudStatus('error');
        setCloudError(formatCloudErrorMessage(err));
      });
    }, delayMs);
    debouncedTimersRef.current.set(key, { timerId, run: fn });
  }

  function runImmediateCloudWrite(fn: (workspaceId: string) => Promise<void>) {
    if (!cloudUser || !cloudIdentity.isVerified || !effectiveWorkspaceId) return;
    const targetWsId = effectiveWorkspaceId;
    void fn(targetWsId).catch((err) => {
      console.error('Cloud sync write error:', err);
      setCloudStatus('error');
      setCloudError(formatCloudErrorMessage(err));
    });
  }

  function guardCanEdit(requireOwner = false): boolean {
    if (isSubscriptionLocked) {
      openUpgradeModal(subscriptionAccess.lockDescription);
      notify(subscriptionAccess.lockTitle);
      return false;
    }
    if (!cloudUser || isOwnWorkspace) return true;
    if (activeWorkspaceRole === 'viewer') {
      notify('Mode Viewer (Baca Saja) — Anda tidak memiliki izin mengubah data di workspace ini.');
      return false;
    }
    if (requireOwner && activeWorkspaceRole !== 'owner') {
      notify(
        'Khusus Pemilik Workspace — Asisten/Editor hanya dapat mengelola Content Queue, Kalender, Visual, & Kampanye.'
      );
      return false;
    }
    return true;
  }

  function notify(message: string) {
    setToastMessage(message);
    window.clearTimeout((window as unknown as { __toastTimer?: number }).__toastTimer);
    (window as unknown as { __toastTimer?: number }).__toastTimer = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }

  // 1. Subscribe to Firebase Auth & Team Memberships (Owned + Incoming)
  useEffect(() => {
    let cancelled = false;
    let unsubOwned: (() => void) | null = null;
    let unsubIncoming: (() => void) | null = null;

    // Pick up any completed signInWithRedirect result (also hydrates Drive token in memory)
    void consumeGoogleRedirectResult().then((res) => {
      if (!cancelled && res) {
        const resIdentity = resolveUserIdentity(res.user);
        setPopupHelpNeeded(false);
        notify(
          res.hasDriveAccess
            ? `Terhubung sebagai ${resIdentity.email || 'Akun Google'} (Cloud Sync + Google Drive aktif).`
            : `Terhubung sebagai ${resIdentity.email || 'Akun Google'} (Cloud Sync aktif).`
        );
      }
    });

    let activeAuthUid: string | null = null;
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (!cancelled) setAuthResolved(true);
      // Ignore Firebase background token refreshes for the exact same signed-in user
      // so we never tear down active listeners or discard unsaved debounced writes.
      if (user && activeAuthUid === user.uid && unsubOwned && unsubIncoming) {
        setCloudUser(user);
        return;
      }

      if (unsubOwned) {
        unsubOwned();
        unsubOwned = null;
      }
      if (unsubIncoming) {
        unsubIncoming();
        unsubIncoming = null;
      }

      if (!user) {
        activeAuthUid = null;
        clearDebouncedTimers();
        const hadSignedInUser = previousSignedInUidRef.current !== null;
        previousSignedInUidRef.current = null;
        clearKnownCloudTimestamps();
        pendingQueueUpdatesRef.current.clear();
        pendingBrandUpsertsRef.current.clear();
        lastSyncedQueueItemRef.current.clear();
        cloudQueueHydratedRef.current = false;
        setCloudQueueHydrated(false);
        if (hadSignedInUser) {
          clearAllLocalWorkspaceData();
          resetWorkspaceMemoryToClean();
        }
        setCloudUser(null);
        setActiveWorkspaceId(null);
        setUserSubscription(null);
        setOwnSubscription(null);
        setWorkspaceIsSuperAdminOwned(false);
        setExplicitOwnWorkspace(false);
        autoPromptedInviteRef.current = null;
        setBillingConfig(DEFAULT_SAAS_BILLING_CONFIG);
        setOwnedMembers([]);
        setIncomingMemberships([]);
        setIncomingLoaded(false);
        setCloudStatus('signed-out');
        setCloudError(null);
        return;
      }

      activeAuthUid = user.uid;
      const identity = resolveUserIdentity(user);
      const prevLocalOwnerUid = getLocalWorkspaceOwnerUid();
      const switchedAccount = Boolean(
        (previousSignedInUidRef.current && previousSignedInUidRef.current !== user.uid) ||
          (prevLocalOwnerUid && prevLocalOwnerUid !== user.uid)
      );
      previousSignedInUidRef.current = user.uid;

      if (switchedAccount) {
        clearDebouncedTimers();
        clearKnownCloudTimestamps();
        pendingQueueUpdatesRef.current.clear();
        pendingBrandUpsertsRef.current.clear();
        lastSyncedQueueItemRef.current.clear();
        cloudQueueHydratedRef.current = false;
        setCloudQueueHydrated(false);
        clearAllLocalWorkspaceData();
        resetWorkspaceMemoryToClean(identity.displayName || undefined);
      }

      setCloudUser(user);
      try {
        setExplicitOwnWorkspace(
          window.localStorage.getItem(`marketeam_explicit_own_ws_v1_${user.uid}`) === '1'
        );
      } catch {
        setExplicitOwnWorkspace(false);
      }
      setActiveWorkspaceId((prev) => {
        if (prev && !switchedAccount) return prev;
        try {
          const saved = window.localStorage.getItem(`marketeam_active_workspace_v1_${user.uid}`);
          if (saved && saved.trim()) return saved.trim();
        } catch {
          // ignore
        }
        return user.uid;
      });
      setOwnWorkspaceName(
        identity.displayName ? `Studio ${identity.displayName}` : 'Workspace Studio Saya'
      );

      if (!identity.isVerified || !identity.email) {
        setCloudStatus('error');
        setCloudError(
          'Alamat email Google belum terbaca pada sesi ini. Klik "Masuk Ulang dengan Google" untuk menyegarkan izin email akun Anda.'
        );
        setIncomingLoaded(true);
        return;
      }

      unsubOwned = subscribeOwnedTeamMemberships(
        user.uid,
        (members) => {
          if (!cancelled) setOwnedMembers(members);
        },
        (err) => {
          console.error('Owned team memberships listener error:', err);
        }
      );

      unsubIncoming = subscribeIncomingTeamMemberships(
        { userUid: user.uid, userEmail: identity.email },
        (memberships) => {
          if (!cancelled) {
            setIncomingMemberships(memberships);
            setIncomingLoaded(true);
          }
        },
        (err) => {
          console.error('Incoming team memberships listener error:', err);
          if (!cancelled) setIncomingLoaded(true);
        }
      );
    });

    return () => {
      cancelled = true;
      flushDebouncedCloudWrites();
      if (unsubOwned) unsubOwned();
      if (unsubIncoming) unsubIncoming();
      unsubAuth();
    };
  }, []);

  // Resolve 1-click ?invite=inv_... link after Google Sign-In
  useEffect(() => {
    if (!cloudUser || !cloudIdentity.isVerified || !pendingInviteTokenId) {
      setUrlPendingInvite(null);
      return;
    }
    let cancelled = false;
    const clearPendingInviteStorage = () => {
      setPendingInviteTokenId(null);
      try {
        window.sessionStorage.removeItem('marketeam_pending_invite_id');
        window.localStorage.removeItem('marketeam_pending_invite_backup_v1');
        if (window.location.search.includes('invite=')) {
          const url = new URL(window.location.href);
          url.searchParams.delete('invite');
          const cleanSearch = url.searchParams.toString();
          window.history.replaceState(
            {},
            '',
            `${url.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${url.hash}`
          );
        }
      } catch {
        // ignore
      }
    };

    void lookupWorkspaceInviteById(pendingInviteTokenId, cloudUser.uid).then((lookup) => {
      if (cancelled) return;
      if (lookup.status === 'pending') {
        if (lookup.invite.ownerId === cloudUser.uid) {
          setUrlPendingInvite(null);
          clearPendingInviteStorage();
          return;
        }
        setInviteResolveError(null);
        setUrlPendingInvite(lookup.invite);
        setTeamModalOpen(true);
        return;
      }

      if (lookup.status === 'already_active_self') {
        setUrlPendingInvite(null);
        setInviteResolveError(null);
        setExplicitOwnWorkspace(false);
        setActiveWorkspaceId(lookup.invite.workspaceId);
        try {
          window.localStorage.removeItem(`marketeam_explicit_own_ws_v1_${cloudUser.uid}`);
          window.localStorage.setItem(
            `marketeam_active_workspace_v1_${cloudUser.uid}`,
            lookup.invite.workspaceId
          );
        } catch {
          // ignore
        }
        clearPendingInviteStorage();
        notify(`Anda sudah tergabung! Membuka Workspace "${lookup.invite.workspaceName}".`);
        return;
      }

      setUrlPendingInvite(null);
      clearPendingInviteStorage();

      const loggedInEmail = cloudIdentity.email || 'akun ini';
      if (lookup.status === 'permission_denied') {
        setInviteResolveError(
          `Link undangan ditolak untuk akun ${loggedInEmail}. Kemungkinan link dikunci khusus untuk email Google lain yang didaftarkan pemilik, atau sesi Google Anda perlu disegarkan. Klik "Ganti Akun Google" di bawah atau minta pemilik klik "Link Baru".`
        );
        setTeamModalOpen(true);
      } else if (lookup.status === 'expired') {
        setInviteResolveError(
          'Link undangan ini sudah kedaluwarsa (melebihi 30 hari). Minta pemilik workspace menekan tombol "Link Baru" di Mode Tim.'
        );
        setTeamModalOpen(true);
      } else if (lookup.status === 'already_active_other') {
        setInviteResolveError(
          'Link undangan ini sudah pernah dipakai oleh akun lain. Minta pemilik workspace membuat undangan baru untuk email Anda.'
        );
        setTeamModalOpen(true);
      } else if (lookup.status === 'revoked') {
        setInviteResolveError('Undangan ini sudah dicabut oleh pemilik workspace.');
        setTeamModalOpen(true);
      } else if (lookup.status === 'not_found') {
        setInviteResolveError(
          'Link undangan tidak ditemukan — kemungkinan pemilik sudah membuat "Link Baru" / "Undang Ulang" sehingga link lama otomatis tidak berlaku. Minta link terbaru dari pemilik.'
        );
        setTeamModalOpen(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [cloudUser?.uid, cloudIdentity.isVerified, cloudIdentity.email, pendingInviteTokenId]);

  // Resolve direct /?workspace=<ownerId> link for already-active team members
  useEffect(() => {
    if (!cloudUser || !cloudIdentity.isVerified || !incomingLoaded || !pendingWorkspaceId) return;

    const clearPendingWorkspace = () => {
      setPendingWorkspaceId(null);
      try {
        window.sessionStorage.removeItem('marketeam_pending_workspace_id');
        window.localStorage.removeItem('marketeam_pending_workspace_backup_v1');
        if (window.location.search.includes('workspace=')) {
          const url = new URL(window.location.href);
          url.searchParams.delete('workspace');
          const cleanSearch = url.searchParams.toString();
          window.history.replaceState(
            {},
            '',
            `${url.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${url.hash}`
          );
        }
      } catch {
        // ignore
      }
    };

    if (pendingWorkspaceId === cloudUser.uid) {
      setActiveWorkspaceId(cloudUser.uid);
      clearPendingWorkspace();
      return;
    }

    const activeMatch = incomingMemberships.find(
      (m) => m.workspaceId === pendingWorkspaceId && m.status === 'active'
    );
    if (activeMatch) {
      setActiveWorkspaceId(activeMatch.workspaceId);
      try {
        window.localStorage.setItem(
          `marketeam_active_workspace_v1_${cloudUser.uid}`,
          activeMatch.workspaceId
        );
      } catch {
        // ignore
      }
      clearPendingWorkspace();
      notify(`Terhubung langsung ke Workspace "${activeMatch.workspaceName}"!`);
      return;
    }

    const pendingMatch = incomingMemberships.find(
      (m) => m.workspaceId === pendingWorkspaceId && m.status === 'pending'
    );
    if (pendingMatch) {
      setTeamModalOpen(true);
      clearPendingWorkspace();
      return;
    }

    clearPendingWorkspace();
    notify(
      'Akun Google ini belum terdaftar di workspace pada link tersebut. Pastikan login memakai email yang diundang.'
    );
  }, [cloudUser?.uid, cloudIdentity.isVerified, incomingLoaded, pendingWorkspaceId, incomingMemberships]);

  // Auto-route team assistants directly into their active shared workspace (or pending invite prompt)
  // so they never land on an empty personal workspace and accidentally trigger a client Trial.
  useEffect(() => {
    if (
      !cloudUser ||
      !cloudIdentity.isVerified ||
      !incomingLoaded ||
      isSuperAdmin ||
      pendingInviteTokenId ||
      pendingWorkspaceId
    ) {
      return;
    }
    if (activeWorkspaceId && activeWorkspaceId !== cloudUser.uid) return;
    // Pure team assistants are ALWAYS routed into their assigned workspace (never allowed to escape to personal workspace)
    if (explicitOwnWorkspace && !isPureTeamAssistant) return;

    const activeShared = mergedIncomingMemberships.find((m) => m.status === 'active');
    if (activeShared) {
      if (explicitOwnWorkspace) {
        setExplicitOwnWorkspace(false);
        try {
          window.localStorage.removeItem(`marketeam_explicit_own_ws_v1_${cloudUser.uid}`);
        } catch {
          // ignore
        }
      }
      setActiveWorkspaceId(activeShared.workspaceId);
      try {
        window.localStorage.setItem(
          `marketeam_active_workspace_v1_${cloudUser.uid}`,
          activeShared.workspaceId
        );
      } catch {
        // ignore
      }
      notify(`Masuk otomatis ke Workspace Tim "${activeShared.workspaceName}".`);
      return;
    }

    const validPending = mergedIncomingMemberships.find(
      (m) => m.status === 'pending' && !isInviteExpired(m)
    );
    if (validPending && autoPromptedInviteRef.current !== validPending.id) {
      autoPromptedInviteRef.current = validPending.id;
      setTeamModalOpen(true);
    }
  }, [
    cloudUser?.uid,
    cloudIdentity.isVerified,
    incomingLoaded,
    isSuperAdmin,
    isPureTeamAssistant,
    pendingInviteTokenId,
    pendingWorkspaceId,
    activeWorkspaceId,
    explicitOwnWorkspace,
    mergedIncomingMemberships,
  ]);

  // Auto-fallback to own workspace if shared access is revoked while inside a shared workspace
  useEffect(() => {
    if (!cloudUser || !incomingLoaded || !activeWorkspaceId) return;
    if (activeWorkspaceId === cloudUser.uid) return;
    const stillActive = incomingMemberships.some(
      (m) => m.workspaceId === activeWorkspaceId && m.status === 'active'
    );
    if (!stillActive) {
      setActiveWorkspaceId(cloudUser.uid);
      try {
        window.localStorage.setItem(`marketeam_active_workspace_v1_${cloudUser.uid}`, cloudUser.uid);
      } catch {
        // ignore
      }
      notify('Akses ke workspace bersama telah berakhir — kembali ke Workspace Utama Anda.');
    }
  }, [cloudUser, incomingLoaded, activeWorkspaceId, incomingMemberships]);

  // Keep backend billing header synced with active workspace owner UID & open upgrade modal on HTTP 402
  useEffect(() => {
    setActiveBillingWorkspaceId(effectiveWorkspaceId);
  }, [effectiveWorkspaceId]);

  useEffect(() => {
    return subscribeSubscriptionLimitEvents((event) => {
      openUpgradeModal(event.message);
      notify(event.message);
    });
  }, []);

  useEffect(() => {
    if (!isSuperAdmin && activeTab === 'admin') {
      setActiveTab('brand');
    }
  }, [isSuperAdmin, activeTab]);

  // Subscribe to SaaS Billing Config & Active Workspace Subscription Document
  useEffect(() => {
    if (!cloudUser || !cloudIdentity.isVerified) {
      setBillingConfig(DEFAULT_SAAS_BILLING_CONFIG);
      return;
    }
    return subscribeSaasBillingConfig((cfg) => {
      setBillingConfig(cfg);
    });
  }, [cloudUser?.uid, cloudIdentity.isVerified]);

  useEffect(() => {
    if (!cloudUser || !cloudIdentity.isVerified || isSuperAdmin) {
      setOwnSubscription(null);
      return;
    }
    return subscribeUserSubscription(cloudUser.uid, (sub) => {
      setOwnSubscription(sub);
    });
  }, [cloudUser?.uid, cloudIdentity.isVerified, isSuperAdmin]);

  useEffect(() => {
    if (!cloudUser || !cloudIdentity.isVerified || !effectiveWorkspaceId) {
      setUserSubscription(null);
      return;
    }
    if (isSuperAdmin && effectiveWorkspaceId === cloudUser.uid) {
      setUserSubscription(null);
      return;
    }
    return subscribeUserSubscription(effectiveWorkspaceId, (sub) => {
      setUserSubscription(sub);
    });
  }, [cloudUser?.uid, cloudIdentity.isVerified, effectiveWorkspaceId, isSuperAdmin]);

  // 2. Subscribe to Active Firestore Workspace (Own Workspace or Shared Team Workspace)
  const workspaceSubscriptionReady = Boolean(
    cloudUser &&
      cloudIdentity.isVerified &&
      effectiveWorkspaceId &&
      (effectiveWorkspaceId !== cloudUser.uid ||
        (incomingLoaded && !pendingInviteTokenId && !pendingWorkspaceId))
  );

  useEffect(() => {
    if (!workspaceSubscriptionReady || !cloudUser || !effectiveWorkspaceId) return;
    const targetWsId = effectiveWorkspaceId;
    const viewingOwn = targetWsId === cloudUser.uid;
    const skipClientTrialBootstrap = skipClientTrialBootstrapRef.current;
    const isCurrentSuperAdmin = isSuperAdminRef.current;

    let cancelled = false;
    let unsubCloud: (() => void) | null = null;
    let cleanupRetry: (() => void) | null = null;

    flushDebouncedCloudWrites();
    clearKnownCloudTimestamps();
    pendingQueueUpdatesRef.current.clear();
    pendingBrandUpsertsRef.current.clear();
    lastSyncedQueueItemRef.current.clear();
    cloudQueueHydratedRef.current = false;
    setCloudQueueHydrated(false);
    setWorkspaceIsSuperAdminOwned(viewingOwn && isCurrentSuperAdmin);
    setCloudStatus('syncing');
    setCloudError(null);

    // Seed local preference for this workspace so switching workspaces restores
    // THIS user's own last-selected brand (independent from other team members).
    const localWsBrand = loadWorkspaceActiveBrandId(targetWsId);
    pendingCloudActiveBrandRef.current = localWsBrand || null;
    let fallbackMetaBrandId: string | null = null;

    void (async () => {
      try {
        if (viewingOwn) {
          if (!skipClientTrialBootstrap) {
            try {
              const subInit = await ensureUserSubscriptionInitialized({
                uid: cloudUser.uid,
                email: cloudIdentity.email || '',
                displayName: cloudIdentity.displayName || '',
              });
              if (!cancelled) {
                if (subInit.claimedGrantPlan) {
                  notify(
                    `Paket ${getPlanDisplayName(subInit.claimedGrantPlan)} Anda otomatis aktif! Selamat menggunakan Marketeam.`
                  );
                } else if (subInit.createdTrial) {
                  notify(
                    'Trial Gratis 7 Hari (10 Kredit AI) aktif! Anda siap mencoba seluruh agen Marketeam.'
                  );
                }
              }
            } catch (subErr) {
              console.error('Subscription bootstrap warning:', subErr);
            }
          }

          if (cancelled) return;

          if (!skipClientTrialBootstrap) {
            const initResult = await ensureCloudWorkspaceInitialized(
              targetWsId,
              latestBundleRef.current,
              {
                isSuperAdmin: isCurrentSuperAdmin,
                ownerDisplayName: cloudIdentity.displayName || undefined,
              }
            );
            if (cancelled) return;

            if (initResult.migratedFromLocal) {
              notify(
                `Cloud Sync aktif! ${initResult.itemCount} data lokal dari perangkat ini berhasil diunggah ke Cloud.`
              );
            } else if (initResult.mergedFromLocal) {
              notify(
                `Cloud Sync aktif! ${initResult.itemCount} data lokal dari perangkat ini berhasil digabungkan ke Cloud.`
              );
            }
          }
        }

        cloudQueueHydratedRef.current = false;
        setCloudQueueHydrated(false);
        unsubCloud = subscribeCloudWorkspace(targetWsId, {
          onMeta: (meta) => {
            if (cancelled) return;
            setWorkspaceIsSuperAdminOwned(Boolean(meta.isSuperAdminWorkspace));
            if (viewingOwn && meta.workspaceName) {
              setOwnWorkspaceName(meta.workspaceName);
            }
            if (meta.webhookProfiles) {
              setWebhookProfiles(meta.webhookProfiles);
              const hasAnyCloudUrl =
                Boolean(meta.webhookProfiles.shared?.url?.trim()) ||
                Object.values(meta.webhookProfiles.byBrand || {}).some((ov) =>
                  Boolean(ov?.url?.trim())
                );
              if (hasAnyCloudUrl) {
                setWebhookSyncStatus('saved');
                setWebhookSyncError(null);
                setWebhookLastSyncedAt((prev) => prev || new Date().toISOString());
              }
            }
            if (meta.webhookLogs) {
              setWebhookLogs(meta.webhookLogs);
            }
            if (meta.algorithmPlaybook) {
              setResearchRadarStore((prev) => ({
                ...prev,
                playbook: meta.algorithmPlaybook!,
              }));
            }
            // Never hijack another user's currently selected brand on real-time meta updates.
            // Store meta.activeBrandId strictly as a cold-start fallback if this device has none.
            if (meta.activeBrandId && !fallbackMetaBrandId) {
              fallbackMetaBrandId = meta.activeBrandId;
            }
            markCloudSyncedIfIdle();
          },
          onBrands: (cloudBrands) => {
            if (cancelled) return;
            const nowMs = Date.now();
            const mergedById = new Map<string, BrandBrain>();
            for (const b of cloudBrands) {
              mergedById.set(b.id, b);
            }
            for (const [brandId, pending] of pendingBrandUpsertsRef.current.entries()) {
              if (pending.expiresAt <= nowMs) {
                pendingBrandUpsertsRef.current.delete(brandId);
              } else {
                mergedById.set(brandId, pending.brand);
              }
            }
            const mergedBrands = Array.from(mergedById.values());
            if (mergedBrands.length === 0) return;
            setBrands(mergedBrands);
            setActiveBrandId((prevId) => {
              // 1. Respect this user's explicit/current brand selection if it still exists
              if (prevId && mergedBrands.some((b) => b.id === prevId)) {
                pendingCloudActiveBrandRef.current = null;
                return prevId;
              }
              // 2. Restore this device's saved brand for this workspace (on initial mount / workspace switch)
              const preferred = pendingCloudActiveBrandRef.current;
              if (preferred && mergedBrands.some((b) => b.id === preferred)) {
                pendingCloudActiveBrandRef.current = null;
                return preferred;
              }
              // 3. Cold-start fallback to workspace default brand or first brand
              if (fallbackMetaBrandId && mergedBrands.some((b) => b.id === fallbackMetaBrandId)) {
                return fallbackMetaBrandId;
              }
              return mergedBrands[0].id;
            });
            markCloudSyncedIfIdle();
          },
          onQueue: (cloudQueue) => {
            if (cancelled) return;
            const nowMs = Date.now();
            const nextSyncedMap = new Map<string, ContentQueueItem>();
            const cloudIdSet = new Set<string>();
            for (const cloudItem of cloudQueue) {
              nextSyncedMap.set(cloudItem.id, cloudItem);
              cloudIdSet.add(cloudItem.id);
            }
            lastSyncedQueueItemRef.current = nextSyncedMap;

            const mergedFromCloud = cloudQueue.map((cloudItem) => {
              const pending = pendingQueueUpdatesRef.current.get(cloudItem.id);
              if (!pending) return cloudItem;
              if (pending.expiresAt <= nowMs) {
                pendingQueueUpdatesRef.current.delete(cloudItem.id);
                return cloudItem;
              }
              return pending.item;
            });

            // Preserve newly created in-flight items not yet echoed back by Firestore
            const pendingNewItems: ContentQueueItem[] = [];
            for (const [itemId, pending] of pendingQueueUpdatesRef.current.entries()) {
              if (pending.expiresAt <= nowMs) {
                pendingQueueUpdatesRef.current.delete(itemId);
                continue;
              }
              if (!cloudIdSet.has(itemId)) {
                pendingNewItems.push(pending.item);
              }
            }

            const mergedQueue =
              pendingNewItems.length > 0
                ? [...pendingNewItems, ...mergedFromCloud]
                : mergedFromCloud;
            queueItemsRef.current = mergedQueue;
            setQueueItems(mergedQueue);
            cloudQueueHydratedRef.current = true;
            setCloudQueueHydrated(true);
            markCloudSyncedIfIdle();
          },
          onCampaigns: (cloudCampaigns) => {
            if (cancelled) return;
            setCampaigns(cloudCampaigns);
            setActiveCampaignId((prev) => {
              if (prev && cloudCampaigns.some((c) => c.id === prev)) return prev;
              return cloudCampaigns[0]?.id ?? null;
            });
            markCloudSyncedIfIdle();
          },
          onCalendars: (cloudCalendars) => {
            if (cancelled) return;
            setCalendarsByBrand(cloudCalendars);
            markCloudSyncedIfIdle();
          },
          onPerformanceReports: (cloudReports) => {
            if (cancelled) return;
            setPerformanceReports(cloudReports);
            markCloudSyncedIfIdle();
          },
          onResearchReports: (cloudResearch) => {
            if (cancelled) return;
            setResearchRadarStore((prev) => ({
              ...prev,
              algorithmByPlatform: {
                ...prev.algorithmByPlatform,
                ...cloudResearch.algorithmByPlatform,
              },
              competitorGapByBrand: {
                ...prev.competitorGapByBrand,
                ...cloudResearch.competitorGapByBrand,
              },
              audienceVoiceByBrand: {
                ...prev.audienceVoiceByBrand,
                ...cloudResearch.audienceVoiceByBrand,
              },
            }));
            markCloudSyncedIfIdle();
          },
          onError: (err) => {
            if (cancelled) return;
            console.error('Cloud workspace listener error:', err);
            setCloudStatus('error');
            setCloudError(formatCloudErrorMessage(err));
          },
        });

        offlineReconnectAttemptsRef.current = 0;
        markCloudSyncedIfIdle();
      } catch (err) {
        if (cancelled) return;
        console.error('Cloud workspace initialization error:', err);
        setCloudStatus('error');
        setCloudError(formatCloudErrorMessage(err));

        if (isTransientFirestoreOfflineError(err) && offlineReconnectAttemptsRef.current < 2) {
          offlineReconnectAttemptsRef.current += 1;
          const scheduleRetry = () => {
            if (!cancelled) {
              setCloudReconnectNonce((n) => n + 1);
            }
          };
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            window.addEventListener('online', scheduleRetry, { once: true });
            cleanupRetry = () => window.removeEventListener('online', scheduleRetry);
          } else {
            const timer = window.setTimeout(scheduleRetry, 4000);
            cleanupRetry = () => window.clearTimeout(timer);
          }
        }
      }
    })();

    return () => {
      cancelled = true;
      flushDebouncedCloudWrites();
      if (cleanupRetry) cleanupRetry();
      if (unsubCloud) unsubCloud();
    };
  }, [
    cloudUser?.uid,
    cloudIdentity.isVerified,
    effectiveWorkspaceId,
    workspaceSubscriptionReady,
    cloudReconnectNonce,
  ]);

  async function handleCloudSignIn(forceConsent = false) {
    setIsCloudBusy(true);
    setCloudDomainIssue(null);
    const shouldForceConsent = forceConsent || Boolean(cloudUser && !cloudIdentity.isVerified);
    const startedAt = Date.now();

    // If popup stays open/white for >12s, reveal non-popup Redirect fallback + Backup option
    const stuckTimer = window.setTimeout(() => {
      setPopupHelpNeeded(true);
    }, 12_000);

    try {
      const { user, hasDriveAccess } = await signInForCloudSync({
        forceConsent: shouldForceConsent,
      });
      window.clearTimeout(stuckTimer);
      setPopupHelpNeeded(false);
      const signedIdentity = resolveUserIdentity(user);
      if (!signedIdentity.isVerified || !signedIdentity.email) {
        setCloudStatus('error');
        setCloudError(
          'Akun Google terhubung tanpa alamat email. Coba klik "Keluar / Ganti Akun Google" lalu masuk kembali.'
        );
        notify('Alamat email Google belum terbaca — coba keluar lalu masuk ulang.');
        return;
      }
      notify(
        hasDriveAccess
          ? `Terhubung sebagai ${signedIdentity.email} (Cloud Sync + Google Drive aktif).`
          : `Terhubung sebagai ${signedIdentity.email} (Cloud Sync aktif).`
      );
    } catch (err) {
      window.clearTimeout(stuckTimer);
      const parsed = parseGoogleAuthError(err);
      if (parsed.silent) {
        if (Date.now() - startedAt > 5_000) {
          setPopupHelpNeeded(true);
        }
        return;
      }
      if (parsed.isUnauthorizedDomain) {
        setCloudDomainIssue(parsed);
        setCloudStatus('error');
        setCloudError(parsed.message);
        notify(
          `Domain "${parsed.hostname}" perlu ditambahkan di Firebase Authorized Domains (klik tombol Cloud Sync untuk tautan cepat).`
        );
        return;
      }
      setPopupHelpNeeded(true);
      setCloudError(parsed.message);
      notify(parsed.message);
    } finally {
      window.clearTimeout(stuckTimer);
      setIsCloudBusy(false);
    }
  }

  async function handleCloudSignInRedirect() {
    setIsCloudBusy(true);
    setCloudError(null);
    try {
      notify('Mengalihkan ke halaman login Google tanpa popup...');
      await signInForCloudSyncRedirect({
        forceConsent: Boolean(cloudUser && !cloudIdentity.isVerified),
      });
    } catch (err) {
      const parsed = parseGoogleAuthError(err);
      setCloudError(parsed.message);
      notify(parsed.message);
      setIsCloudBusy(false);
    }
  }

  async function handleCloudSignOut() {
    setIsCloudBusy(true);
    try {
      await flushDebouncedCloudWritesAsync();
      clearDebouncedTimers();
      clearKnownCloudTimestamps();
      await signOutGoogleDrive();
      clearAllLocalWorkspaceData();
      resetWorkspaceMemoryToClean();
      notify(
        'Berhasil keluar dari akun Google. Cache lokal perangkat dibersihkan agar aman saat ganti akun.'
      );
    } catch (err) {
      console.error('Sign out error:', err);
      notify('Gagal keluar dari akun Google. Coba lagi.');
    } finally {
      setIsCloudBusy(false);
    }
  }

  async function handleForceSyncLocalToCloud() {
    if (!cloudUser || !cloudIdentity.isVerified) return;
    if (isPureTeamAssistant) {
      notify('Akun Asisten hanya beroperasi di Workspace Tim yang disediakan pemilik.');
      return;
    }
    if (isSubscriptionLocked) {
      openUpgradeModal(subscriptionAccess.lockDescription);
      notify(subscriptionAccess.lockTitle);
      return;
    }
    if (!isOwnWorkspace) {
      notify('Sinkronisasi paksa lokal → Cloud hanya tersedia di Workspace Utama Anda.');
      return;
    }
    setIsCloudBusy(true);
    setCloudStatus('syncing');
    setCloudError(null);
    try {
      const bundle = latestBundleRef.current;
      const count = await uploadBundleItemsToCloud(cloudUser.uid, bundle);
      await saveCloudWorkspaceMeta(cloudUser.uid, {
        activeBrandId: bundle.activeBrandId,
        workspaceName: ownWorkspaceName,
        webhookProfiles: bundle.webhookProfiles,
        webhookLogs: bundle.webhookLogs,
        isSuperAdminWorkspace: isSuperAdmin,
      });
      setCloudStatus('synced');
      notify(`Sinkronisasi selesai! ${count} item dari perangkat ini sudah diperbarui di Cloud.`);
    } catch (err) {
      console.error('Force sync error:', err);
      const friendly = formatCloudErrorMessage(err);
      setCloudStatus('error');
      setCloudError(friendly);
      notify(friendly);
    } finally {
      setIsCloudBusy(false);
    }
  }

  function handleSelectBrand(id: string, showToast = false) {
    if (allowedBrandIdSet && !allowedBrandIdSet.has(id)) {
      return;
    }
    setActiveBrandId(id);
    pendingCloudActiveBrandRef.current = id;
    const wsKey = effectiveWorkspaceId || 'local';
    saveWorkspaceActiveBrandId(wsKey, id);
    if (isOwnWorkspace) {
      saveActiveBrandId(id);
    }
    if (showToast) {
      const selected = visibleBrands.find((b) => b.id === id);
      if (selected) {
        notify(`Konteks aktif beralih ke Brand Brain "${selected.brandName}".`);
      }
    }
  }

  function handleSaveBrand(updated: BrandBrain) {
    if (!guardCanEdit(false)) return;
    const previous = brands.find((b) => b.id === updated.id);
    const oldName = previous?.brandName?.trim() || '';
    const newName = updated.brandName.trim();
    const renamed = Boolean(oldName && newName && oldName !== newName);

    setBrands((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));

    let renamedQueueItems: ContentQueueItem[] = [];
    if (renamed) {
      const oldNorm = oldName.toLowerCase().replace(/[^a-z0-9]/g, '');
      const nowIso = new Date().toISOString();
      renamedQueueItems = queueItems
        .filter((it) => {
          const itNorm = it.brandName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
          return (
            it.brandName.trim().toLowerCase() === oldName.toLowerCase() ||
            (oldNorm.length > 0 && itNorm === oldNorm)
          );
        })
        .map((it) => ({ ...it, brandName: newName, updatedAt: nowIso }));

      if (renamedQueueItems.length > 0) {
        const renamedMap = new Map(renamedQueueItems.map((it) => [it.id, it]));
        setQueueItems((prev) => prev.map((it) => renamedMap.get(it.id) ?? it));
      }
    }

    if (cloudUser && cloudIdentity.isVerified && effectiveWorkspaceId) {
      const targetWs = effectiveWorkspaceId;
      const asEditor = !isOwnWorkspace && activeWorkspaceRole === 'editor';
      scheduleDebouncedCloudWrite(
        `brand:${updated.id}`,
        async () => {
          await (asEditor
            ? updateCloudBrandAsEditor(targetWs, updated)
            : upsertCloudBrand(targetWs, updated));
          if (renamedQueueItems.length > 0) {
            await upsertCloudQueueItems(targetWs, renamedQueueItems);
          }
        },
        450
      );
    }
  }

  function registerPendingBrandUpsert(brand: BrandBrain): number {
    const token = (pendingBrandTokenRef.current += 1);
    pendingBrandUpsertsRef.current.set(brand.id, {
      brand,
      token,
      expiresAt: Date.now() + 15_000,
    });
    return token;
  }

  function clearPendingBrandUpsert(brandId: string, token: number) {
    const current = pendingBrandUpsertsRef.current.get(brandId);
    if (current && current.token === token) {
      pendingBrandUpsertsRef.current.delete(brandId);
    }
  }

  function handleCreateBrand(brand: BrandBrain) {
    if (!guardCanEdit(true)) return;
    if (cloudUser && !isSuperAdmin && brands.length >= subscriptionAccess.maxBrands) {
      const msg = `Batas Brand Brain paket ${subscriptionAccess.planLabel} (${subscriptionAccess.maxBrands} Brand) telah tercapai. Upgrade paket untuk menambah Brand klien baru.`;
      openUpgradeModal(msg);
      notify(msg);
      return;
    }
    setBrands((prev) => [brand, ...prev]);
    setActiveBrandId(brand.id);
    pendingCloudActiveBrandRef.current = brand.id;
    const brandToken = registerPendingBrandUpsert(brand);
    runImmediateCloudWrite(async (uid) => {
      try {
        await upsertCloudBrand(uid, brand);
        clearPendingBrandUpsert(brand.id, brandToken);
        await saveCloudWorkspaceMeta(uid, {
          activeBrandId: brand.id,
          workspaceName: ownWorkspaceName,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: latestBundleRef.current.webhookLogs,
          isSuperAdminWorkspace: isOwnWorkspace && isSuperAdmin,
        });
        setCloudStatus('synced');
        setCloudError(null);
      } catch (err) {
        clearPendingBrandUpsert(brand.id, brandToken);
        throw err;
      }
    });
  }

  function handleInstallFeedKreatifStarterKit(openQueueAfter = false) {
    if (!guardCanEdit(true)) return;

    const existingBrand = brands.find((b) => b.id === FEEDKREATIF_BRAND_ID);
    if (!existingBrand && cloudUser && !isSuperAdmin && brands.length >= subscriptionAccess.maxBrands) {
      const msg = `Batas Brand Brain paket ${subscriptionAccess.planLabel} (${subscriptionAccess.maxBrands} Brand) telah tercapai. Upgrade paket untuk menambahkan Starter Kit FeedKreatif.`;
      openUpgradeModal(msg);
      notify(msg);
      return;
    }
    const starterBrand = existingBrand ?? buildFeedKreatifBrandBrain();
    const existingIds = new Set(queueItems.map((q) => q.id));
    const missingItems = buildFeedKreatifStarterCarousels().filter(
      (item) => !existingIds.has(item.id)
    );

    if (!existingBrand) {
      setBrands((prev) => [starterBrand, ...prev]);
    }
    setActiveBrandId(starterBrand.id);
    pendingCloudActiveBrandRef.current = starterBrand.id;

    if (missingItems.length > 0) {
      setQueueItems((prev) => [...missingItems, ...prev]);
    }

    const brandToken = !existingBrand ? registerPendingBrandUpsert(starterBrand) : null;
    const queueTokens = missingItems.map((it) => ({
      id: it.id,
      token: registerPendingQueueUpdate(it),
    }));

    runImmediateCloudWrite(async (uid) => {
      try {
        if (!existingBrand) {
          await upsertCloudBrand(uid, starterBrand);
        }
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        await saveCloudWorkspaceMeta(uid, {
          activeBrandId: starterBrand.id,
          workspaceName: ownWorkspaceName,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: latestBundleRef.current.webhookLogs,
          isSuperAdminWorkspace: isOwnWorkspace && isSuperAdmin,
        });
        if (missingItems.length > 0) {
          await insertCloudQueueItemsIfMissing(uid, missingItems);
        }
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        setCloudStatus('synced');
        setCloudError(null);
      } catch (err) {
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        notify(`Gagal menyinkronkan Starter Kit FeedKreatif ke Cloud: ${formatCloudErrorMessage(err)}`);
        throw err;
      }
    });

    if (openQueueAfter) {
      setActiveTab('queue');
    }

    notify(
      !existingBrand && missingItems.length > 0
        ? `Starter Kit FeedKreatif aktif! Brand Brain + ${missingItems.length} Carousel Pinned 4:5 sudah masuk Content Queue.`
        : missingItems.length > 0
        ? `${missingItems.length} Carousel Pinned 4:5 FeedKreatif ditambahkan ke Content Queue.`
        : 'Brand Brain FeedKreatif sudah aktif di workspace ini.'
    );
  }

  function handleInstallGarvinoesStarterKit(openQueueAfter = false) {
    if (!guardCanEdit(true)) return;

    const existingBrand = brands.find((b) => b.id === GARVINOES_BRAND_ID);
    if (!existingBrand && cloudUser && !isSuperAdmin && brands.length >= subscriptionAccess.maxBrands) {
      const msg = `Batas Brand Brain paket ${subscriptionAccess.planLabel} (${subscriptionAccess.maxBrands} Brand) telah tercapai. Upgrade paket untuk menambahkan Percontohan Brand Brain GARVINOES.`;
      openUpgradeModal(msg);
      notify(msg);
      return;
    }

    const shouldUpgradeBrand = Boolean(existingBrand && needsGarvinoesResearchUpgrade(existingBrand));
    const starterBrand = existingBrand
      ? shouldUpgradeBrand
        ? applyGarvinoesResearchUpgrade(existingBrand)
        : existingBrand
      : buildGarvinoesBrandBrain();

    const freshStarterItems = buildGarvinoesStarterQueueItems();
    const existingIds = new Set(queueItems.map((q) => q.id));
    const missingItems = freshStarterItems.filter((item) => !existingIds.has(item.id));
    const freshBlogItem = freshStarterItems.find((item) => item.id === GARVINOES_STARTER_QUEUE_IDS[0]);
    const shouldRefreshBlog = Boolean(
      shouldUpgradeBrand && freshBlogItem && existingIds.has(GARVINOES_STARTER_QUEUE_IDS[0])
    );

    if (!existingBrand) {
      setBrands((prev) => [starterBrand, ...prev]);
    } else if (shouldUpgradeBrand) {
      setBrands((prev) => prev.map((b) => (b.id === starterBrand.id ? starterBrand : b)));
    }
    setActiveBrandId(starterBrand.id);
    pendingCloudActiveBrandRef.current = starterBrand.id;

    const itemsToSync: ContentQueueItem[] = [...missingItems];
    if (shouldRefreshBlog && freshBlogItem) {
      itemsToSync.push(freshBlogItem);
    }

    if (missingItems.length > 0 || shouldRefreshBlog) {
      setQueueItems((prev) => {
        const updatedExisting = shouldRefreshBlog && freshBlogItem
          ? prev.map((it) => (it.id === freshBlogItem.id ? freshBlogItem : it))
          : prev;
        return missingItems.length > 0 ? [...missingItems, ...updatedExisting] : updatedExisting;
      });
    }

    const shouldUpsertBrand = !existingBrand || shouldUpgradeBrand;
    const brandToken = shouldUpsertBrand ? registerPendingBrandUpsert(starterBrand) : null;
    const queueTokens = itemsToSync.map((it) => ({
      id: it.id,
      token: registerPendingQueueUpdate(it),
    }));

    runImmediateCloudWrite(async (uid) => {
      try {
        if (shouldUpsertBrand) {
          await upsertCloudBrand(uid, starterBrand);
        }
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        await saveCloudWorkspaceMeta(uid, {
          activeBrandId: starterBrand.id,
          workspaceName: ownWorkspaceName,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: latestBundleRef.current.webhookLogs,
          isSuperAdminWorkspace: isOwnWorkspace && isSuperAdmin,
        });
        if (itemsToSync.length > 0) {
          await insertCloudQueueItemsIfMissing(uid, itemsToSync);
        }
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        setCloudStatus('synced');
        setCloudError(null);
      } catch (err) {
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        notify(`Gagal menyinkronkan Starter Kit GARVINOES ke Cloud: ${formatCloudErrorMessage(err)}`);
        throw err;
      }
    });

    if (openQueueAfter) {
      setActiveTab('queue');
    }

    notify(
      shouldUpgradeBrand
        ? 'Brand Brain & Artikel Blog Pilar GARVINOES berhasil diperbarui dengan data Riset Google Mendalam (Keyword Intent, Ulasan Pembeli & Peta 5 Kompetitor).'
        : !existingBrand && missingItems.length > 0
        ? `Percontohan GARVINOES (berbasis Riset Google) aktif! Brand Brain + Artikel Blog Pilar & ${missingItems.length - 1} konten relevan sudah masuk Content Queue.`
        : missingItems.length > 0
        ? `${missingItems.length} konten percontohan GARVINOES ditambahkan ke Content Queue.`
        : 'Brand Brain GARVINOES sudah aktif & terbaru di workspace ini.'
    );
  }

  function handleInstallMarketeamStarterKit(openQueueAfter = false) {
    if (!guardCanEdit(true)) return;

    const existingBrand = brands.find((b) => b.id === MARKETEAM_BRAND_ID);
    if (!existingBrand && cloudUser && !isSuperAdmin && brands.length >= subscriptionAccess.maxBrands) {
      const msg = `Batas Brand Brain paket ${subscriptionAccess.planLabel} (${subscriptionAccess.maxBrands} Brand) telah tercapai. Upgrade paket untuk menambahkan Brand Brain resmi MARKETEAM.`;
      openUpgradeModal(msg);
      notify(msg);
      return;
    }

    const shouldUpgradeEcosystem = existingBrand
      ? needsMarketeamEcosystemUpgrade(existingBrand)
      : false;
    const starterBrand = existingBrand
      ? shouldUpgradeEcosystem
        ? applyMarketeamEcosystemUpgrade(existingBrand)
        : existingBrand
      : buildMarketeamBrandBrain();
    const existingIds = new Set(queueItems.map((q) => q.id));
    const missingItems = buildMarketeamStarterCarousels().filter(
      (item) => !existingIds.has(item.id)
    );

    if (!existingBrand) {
      setBrands((prev) => [starterBrand, ...prev]);
    } else if (shouldUpgradeEcosystem) {
      setBrands((prev) =>
        prev.map((b) => (b.id === starterBrand.id ? starterBrand : b))
      );
    }
    setActiveBrandId(starterBrand.id);
    pendingCloudActiveBrandRef.current = starterBrand.id;

    if (missingItems.length > 0) {
      setQueueItems((prev) => [...missingItems, ...prev]);
    }

    const brandToken =
      !existingBrand || shouldUpgradeEcosystem ? registerPendingBrandUpsert(starterBrand) : null;
    const queueTokens = missingItems.map((it) => ({
      id: it.id,
      token: registerPendingQueueUpdate(it),
    }));

    runImmediateCloudWrite(async (uid) => {
      try {
        if (!existingBrand || shouldUpgradeEcosystem) {
          await upsertCloudBrand(uid, starterBrand);
        }
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        await saveCloudWorkspaceMeta(uid, {
          activeBrandId: starterBrand.id,
          workspaceName: ownWorkspaceName,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: latestBundleRef.current.webhookLogs,
          isSuperAdminWorkspace: isOwnWorkspace && isSuperAdmin,
        });
        if (missingItems.length > 0) {
          await insertCloudQueueItemsIfMissing(uid, missingItems);
        }
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        setCloudStatus('synced');
        setCloudError(null);
      } catch (err) {
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        notify(`Gagal menyinkronkan Brand Brain MARKETEAM ke Cloud: ${formatCloudErrorMessage(err)}`);
        throw err;
      }
    });

    if (openQueueAfter) {
      setActiveTab('queue');
    }

    notify(
      !existingBrand && missingItems.length > 0
        ? `Brand Brain resmi MARKETEAM (MARK · MARKET · TEAM + Sinergi obeeAcademy) aktif! Logo monogram + ${missingItems.length} Naskah Pin Carousel siap di Content Queue.`
        : shouldUpgradeEcosystem && missingItems.length > 0
        ? `Strategi Sinergi obeeAcademy & Ekosistem berhasil ditambahkan ke Brand Brain MARKETEAM + ${missingItems.length} Naskah Pin masuk Content Queue!`
        : shouldUpgradeEcosystem
        ? 'Strategi Promosi via obeeAcademy (Show, Don\'t Sell) & Ekosistem Produk Digital berhasil ditambahkan ke Brand Brain MARKETEAM!'
        : missingItems.length > 0
        ? `${missingItems.length} Naskah Pin Carousel MARKETEAM ditambahkan ke Content Queue.`
        : 'Brand Brain resmi MARKETEAM sudah aktif dengan panduan terbaru.'
    );
  }

  function handleInstallObeeAcademyStarterKit(openQueueAfter = false) {
    if (!guardCanEdit(true)) return;

    const existingBrand = brands.find(
      (b) => b.id === OBEE_ACADEMY_BRAND_ID || b.brandName.trim().toLowerCase().includes('obeeacademy')
    );
    if (!existingBrand && cloudUser && !isSuperAdmin && brands.length >= subscriptionAccess.maxBrands) {
      const msg = `Batas Brand Brain paket ${subscriptionAccess.planLabel} (${subscriptionAccess.maxBrands} Brand) telah tercapai. Upgrade paket untuk menambahkan Starter Kit obeeAcademy.`;
      openUpgradeModal(msg);
      notify(msg);
      return;
    }

    const shouldUpgradeBrand = existingBrand
      ? needsObeeAcademyVisualUpgrade(existingBrand)
      : false;
    const starterBrand = existingBrand
      ? shouldUpgradeBrand
        ? applyObeeAcademyVisualUpgrade(existingBrand)
        : existingBrand
      : buildObeeAcademyBrandBrain();

    // Clean deprecated rebrand/gaptek/superseded items & polish mentor copy on remaining obeeAcademy queue items
    const deprecatedItems = queueItems.filter(isDeprecatedObeeRebrandQueueItem);
    const deprecatedIds = new Set(deprecatedItems.map((it) => it.id));
    deprecatedItems.forEach((item) => {
      pendingQueueUpdatesRef.current.delete(item.id);
      if (item.cloudScheduleMessageId) {
        void requestCancelCloudWebhookSchedule(item.cloudScheduleMessageId).catch(() => undefined);
      }
    });

    const cleanedExistingQueue: ContentQueueItem[] = [];
    const updatedExistingItems: ContentQueueItem[] = [];
    for (const item of queueItems) {
      if (deprecatedIds.has(item.id)) continue;
      const { updated, changed } = sanitizeObeeAcademyQueueItem(item);
      cleanedExistingQueue.push(updated);
      if (changed) updatedExistingItems.push(updated);
    }

    const existingIds = new Set(cleanedExistingQueue.map((q) => q.id));
    const missingItems = [
      ...buildObeeAcademyAuditRecommendedQueue(starterBrand.brandName),
      ...buildObeeAcademyAuditPart2Queue(starterBrand.brandName),
      ...buildObeeAcademyAuditMediaB2bQueue(starterBrand.brandName),
    ].filter((item) => !existingIds.has(item.id));

    if (!existingBrand) {
      setBrands((prev) => [starterBrand, ...prev]);
    } else if (shouldUpgradeBrand) {
      setBrands((prev) =>
        prev.map((b) => (b.id === starterBrand.id ? starterBrand : b))
      );
    }
    setActiveBrandId(starterBrand.id);
    pendingCloudActiveBrandRef.current = starterBrand.id;

    if (deprecatedItems.length > 0 || updatedExistingItems.length > 0 || missingItems.length > 0) {
      const nextQueue = [...missingItems, ...cleanedExistingQueue];
      queueItemsRef.current = nextQueue;
      setQueueItems(nextQueue);
    }

    try {
      window.localStorage.setItem(
        `marketeam_obee_grid9_seeded_v1:${effectiveWorkspaceId || 'local'}`,
        '1'
      );
    } catch {
      // ignore storage errors
    }

    const itemsToUpsert = [...missingItems, ...updatedExistingItems];
    const brandToken =
      !existingBrand || shouldUpgradeBrand ? registerPendingBrandUpsert(starterBrand) : null;
    const queueTokens = itemsToUpsert.map((it) => ({
      id: it.id,
      token: registerPendingQueueUpdate(it),
    }));

    runImmediateCloudWrite(async (uid) => {
      try {
        if (!existingBrand || shouldUpgradeBrand) {
          await upsertCloudBrand(uid, starterBrand);
        }
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        await saveCloudWorkspaceMeta(uid, {
          activeBrandId: starterBrand.id,
          workspaceName: ownWorkspaceName,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: latestBundleRef.current.webhookLogs,
          isSuperAdminWorkspace: isOwnWorkspace && isSuperAdmin,
        });
        if (deprecatedItems.length > 0) {
          await deleteCloudQueueItems(
            uid,
            deprecatedItems.map((it) => it.id)
          );
        }
        if (missingItems.length > 0) {
          await insertCloudQueueItemsIfMissing(uid, missingItems);
        }
        if (updatedExistingItems.length > 0) {
          await upsertCloudQueueItems(uid, updatedExistingItems);
        }
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        setCloudStatus('synced');
        setCloudError(null);
      } catch (err) {
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        notify(`Gagal menyinkronkan Starter Kit obeeAcademy ke Cloud: ${formatCloudErrorMessage(err)}`);
        throw err;
      }
    });

    if (openQueueAfter) {
      setActiveTab('queue');
    }

    const cleanupNotes: string[] = [];
    if (deprecatedItems.length > 0) {
      cleanupNotes.push(`${deprecatedItems.length} item lama dibersihkan`);
    }
    if (updatedExistingItems.length > 0) {
      cleanupNotes.push(`${updatedExistingItems.length} draf diperhalus`);
    }
    const cleanupSuffix = cleanupNotes.length > 0 ? ` (${cleanupNotes.join(', ')})` : '';

    notify(
      !existingBrand && missingItems.length > 0
        ? `Starter Kit obeeAcademy aktif! Brand Brain + Palet B2C + ${missingItems.length} Konten Grid 3x3 siap di Content Queue.`
        : missingItems.length > 0
          ? `${missingItems.length} Konten Grid 3x3 obeeAcademy ditambahkan ke Content Queue${cleanupSuffix}.`
          : shouldUpgradeBrand
            ? `Brand Brain & Visual Identity obeeAcademy berhasil disinkronkan${cleanupSuffix}!`
            : cleanupNotes.length > 0
              ? `Content Queue obeeAcademy berhasil dibersihkan${cleanupSuffix}.`
              : 'Brand Brain & 9 Konten Grid 3x3 obeeAcademy sudah lengkap di Content Queue.'
    );
  }

  // NOTE: Automatic background starter-kit seeding for obeeAcademy has been permanently disabled
  // to prevent race conditions before Cloud Content Queue finishes loading from ever overwriting
  // user-edited, Visual-Studio-rendered, or scheduled posts. Starter kits only run when explicitly
  // triggered by the user and strictly check Firestore non-existence first.

  function handleInstallBuktiIndonesiaStarterKit(openQueueAfter = false) {
    if (!guardCanEdit(true)) return;

    const existingBrand = brands.find((b) => isBuktiIndonesiaBrand(b));
    if (!existingBrand && cloudUser && !isSuperAdmin && brands.length >= subscriptionAccess.maxBrands) {
      const msg = `Batas Brand Brain paket ${subscriptionAccess.planLabel} (${subscriptionAccess.maxBrands} Brand) telah tercapai. Upgrade paket untuk menambahkan Brand Brain Bukti Indonesia.`;
      openUpgradeModal(msg);
      notify(msg);
      return;
    }

    const shouldUpgradeBrand = existingBrand
      ? needsBuktiIndonesiaUpgrade(existingBrand)
      : false;
    const starterBrand = existingBrand
      ? shouldUpgradeBrand
        ? applyBuktiIndonesiaUpgrade(existingBrand)
        : existingBrand
      : buildBuktiIndonesiaBrandBrain();

    const existingIds = new Set(queueItems.map((q) => q.id));
    const missingItems = buildBuktiIndonesiaStarterQueue().filter((item) => !existingIds.has(item.id));

    if (!existingBrand) {
      setBrands((prev) => [starterBrand, ...prev]);
    } else if (shouldUpgradeBrand) {
      setBrands((prev) => prev.map((b) => (b.id === starterBrand.id ? starterBrand : b)));
    }
    setActiveBrandId(starterBrand.id);
    pendingCloudActiveBrandRef.current = starterBrand.id;

    if (missingItems.length > 0) {
      const nextQueue = [...missingItems, ...queueItems];
      queueItemsRef.current = nextQueue;
      setQueueItems(nextQueue);
    }

    try {
      window.localStorage.setItem(
        `marketeam_bukti_indonesia_seeded_v2:${effectiveWorkspaceId || 'local'}`,
        '1'
      );
    } catch {
      // ignore storage errors
    }

    const brandToken =
      !existingBrand || shouldUpgradeBrand ? registerPendingBrandUpsert(starterBrand) : null;
    const queueTokens = missingItems.map((it) => ({
      id: it.id,
      token: registerPendingQueueUpdate(it),
    }));

    runImmediateCloudWrite(async (uid) => {
      try {
        if (!existingBrand || shouldUpgradeBrand) {
          await upsertCloudBrand(uid, starterBrand);
        }
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        await saveCloudWorkspaceMeta(uid, {
          activeBrandId: starterBrand.id,
          workspaceName: ownWorkspaceName,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: latestBundleRef.current.webhookLogs,
          isSuperAdminWorkspace: isOwnWorkspace && isSuperAdmin,
        });
        if (missingItems.length > 0) {
          await insertCloudQueueItemsIfMissing(uid, missingItems);
        }
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        setCloudStatus('synced');
        setCloudError(null);
      } catch (err) {
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        notify(`Gagal menyinkronkan Brand Brain Bukti Indonesia ke Cloud: ${formatCloudErrorMessage(err)}`);
        throw err;
      }
    });

    if (openQueueAfter) {
      setActiveTab('queue');
    }

    notify(
      !existingBrand && missingItems.length > 0
        ? `Brand Brain Bukti Indonesia aktif! Palet Earthy Nusantara, logo monokrom & ${missingItems.length} Konten Grid 3x3 siap di Content Queue.`
        : missingItems.length > 0
          ? `${missingItems.length} Konten Tambahan Bukti Indonesia ditambahkan ke Content Queue.`
          : shouldUpgradeBrand
            ? 'Brand Brain & Visual Identity Bukti Indonesia berhasil disinkronkan!'
            : 'Brand Brain & 9 Konten Grid 3x3 Bukti Indonesia sudah lengkap.'
    );
  }

  // NOTE: Automatic background starter-kit seeding for Bukti Indonesia has been permanently disabled
  // so existing user-edited/scheduled Content Queue posts can never be overwritten during Cloud load.

  function handleInstallKaidahKerjaStarterKit(
    openQueueAfter = false,
    logoVariant?: KaidahKerjaLogoVariant
  ) {
    if (!guardCanEdit(true)) return;

    const existingBrand = brands.find((b) => isKaidahKerjaBrand(b));
    if (!existingBrand && cloudUser && !isSuperAdmin && brands.length >= subscriptionAccess.maxBrands) {
      const msg = `Batas Brand Brain paket ${subscriptionAccess.planLabel} (${subscriptionAccess.maxBrands} Brand) telah tercapai. Upgrade paket untuk menambahkan Brand Brain Kaidah Kerja.`;
      openUpgradeModal(msg);
      notify(msg);
      return;
    }

    const shouldUpgradeBrand = existingBrand
      ? needsKaidahKerjaUpgrade(existingBrand) || Boolean(logoVariant)
      : false;
    const starterBrand = existingBrand
      ? shouldUpgradeBrand
        ? applyKaidahKerjaUpgrade(existingBrand, logoVariant)
        : existingBrand
      : buildKaidahKerjaBrandBrain(logoVariant || 'primary');

    const existingIds = new Set(queueItems.map((q) => q.id));
    const missingItems = buildKaidahKerjaStarterQueue().filter((item) => !existingIds.has(item.id));

    if (!existingBrand) {
      setBrands((prev) => [starterBrand, ...prev]);
    } else if (shouldUpgradeBrand) {
      setBrands((prev) => prev.map((b) => (b.id === starterBrand.id ? starterBrand : b)));
    }
    setActiveBrandId(starterBrand.id);
    pendingCloudActiveBrandRef.current = starterBrand.id;

    if (missingItems.length > 0) {
      const nextQueue = [...missingItems, ...queueItems];
      queueItemsRef.current = nextQueue;
      setQueueItems(nextQueue);
    }

    try {
      window.localStorage.setItem(
        `marketeam_kaidah_kerja_seeded_v1:${effectiveWorkspaceId || 'local'}`,
        '1'
      );
    } catch {
      // ignore storage errors
    }

    const brandToken =
      !existingBrand || shouldUpgradeBrand ? registerPendingBrandUpsert(starterBrand) : null;
    const queueTokens = missingItems.map((it) => ({
      id: it.id,
      token: registerPendingQueueUpdate(it),
    }));

    runImmediateCloudWrite(async (uid) => {
      try {
        if (!existingBrand || shouldUpgradeBrand) {
          await upsertCloudBrand(uid, starterBrand);
        }
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        await saveCloudWorkspaceMeta(uid, {
          activeBrandId: starterBrand.id,
          workspaceName: ownWorkspaceName,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: latestBundleRef.current.webhookLogs,
          isSuperAdminWorkspace: isOwnWorkspace && isSuperAdmin,
        });
        if (missingItems.length > 0) {
          await insertCloudQueueItemsIfMissing(uid, missingItems);
        }
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        setCloudStatus('synced');
        setCloudError(null);
      } catch (err) {
        if (brandToken !== null) clearPendingBrandUpsert(starterBrand.id, brandToken);
        queueTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
        notify(`Gagal menyinkronkan Brand Brain Kaidah Kerja ke Cloud: ${formatCloudErrorMessage(err)}`);
        throw err;
      }
    });

    if (openQueueAfter) {
      setActiveTab('queue');
    }

    notify(
      !existingBrand && missingItems.length > 0
        ? `Brand Brain Kaidah Kerja (@kaidahkerja) aktif! Palet Navy Editorial, logo minimalis & ${missingItems.length} Draft Peluncuran Minggu 1–2 siap di Content Queue.`
        : missingItems.length > 0
          ? `${missingItems.length} Draft Peluncuran Kaidah Kerja ditambahkan ke Content Queue.`
          : shouldUpgradeBrand
            ? 'Brand Brain & Logo Kaidah Kerja (@kaidahkerja) berhasil diperbarui!'
            : 'Brand Brain & 9 Draft Peluncuran Kaidah Kerja sudah lengkap.'
    );
  }

  // One-time non-destructive insertion & Visual Studio upgrade of all 9 Kaidah Kerja (@kaidahkerja)
  // launch items (#0-#8) — adds 9:16 Reels covers (#0, #2, #5, #7) + 6 modern photo layouts (#1, #4, #6, #8)
  // without touching Published items or custom uploaded photos.
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;
    const kaidahBrand = brands.find((b) => isKaidahKerjaBrand(b));
    if (!kaidahBrand) return;

    const storageKey = `marketeam_kaidah_launch_9pack_v3:${effectiveWorkspaceId || 'local'}`;
    if (kaidahSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    const upgradedMap = new Map<string, ContentQueueItem>();
    for (const q of queueItemsRef.current) {
      const upgraded = upgradeKaidahKerjaVisualDraft(q);
      if (upgraded) {
        upgradedMap.set(q.id, upgraded);
      }
    }
    const upgradedItems = Array.from(upgradedMap.values());

    const existingIds = new Set(queueItemsRef.current.map((q) => q.id));
    const missingKaidahItems = buildKaidahKerjaStarterQueue()
      .map((item) => ({
        ...item,
        brandName: kaidahBrand.brandName || item.brandName,
      }))
      .filter((item) => !existingIds.has(item.id));

    if (missingKaidahItems.length === 0 && upgradedItems.length === 0) {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
      return;
    }

    const updatedExistingQueue =
      upgradedMap.size > 0
        ? queueItemsRef.current.map((q) => upgradedMap.get(q.id) ?? q)
        : queueItemsRef.current;
    const nextQueue = [...missingKaidahItems, ...updatedExistingQueue];
    queueItemsRef.current = nextQueue;
    setQueueItems(nextQueue);

    if (cloudUser && isOwnWorkspace) {
      kaidahSyncInFlightRef.current = storageKey;
      const allTouched = [...upgradedItems, ...missingKaidahItems];
      const tokens = allTouched.map((item) => ({
        id: item.id,
        token: registerPendingQueueUpdate(item),
      }));
      runImmediateCloudWrite(async (uid) => {
        try {
          if (upgradedItems.length > 0) {
            await upsertCloudQueueItems(uid, upgradedItems);
          }
          if (missingKaidahItems.length > 0) {
            await insertCloudQueueItemsIfMissing(uid, missingKaidahItems);
          }
          allTouched.forEach((item) => lastSyncedQueueItemRef.current.set(item.id, item));
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          markCloudSyncedIfIdle();
        } catch (err) {
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          console.error('Kaidah Kerja starter queue sync error:', err);
        } finally {
          if (kaidahSyncInFlightRef.current === storageKey) {
            kaidahSyncInFlightRef.current = null;
          }
        }
      });
    } else {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [brands, cloudQueueHydrated, cloudStatus, cloudUser, effectiveWorkspaceId, isOwnWorkspace]);

  // One-time safe cleanup & replacement for @obeeacademy based on Master Brand Brain Audit:
  // Deletes ONLY unscheduled & unpublished obeeAcademy items (strictly preserving Scheduled, Published,
  // and any item with active cloud/auto-publish schedules) and inserts the 3 Audit-Recommended items.
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;
    const obeeBrand = brands.find((b) => {
      const n = b.brandName.trim().toLowerCase();
      return (
        b.id === OBEE_ACADEMY_BRAND_ID ||
        n.includes('obeeacademy') ||
        n.includes('obee academy')
      );
    });
    if (!obeeBrand) return;

    const storageKey = `marketeam_obee_audit_replace_v1:${effectiveWorkspaceId || 'local'}`;
    if (obeeAuditSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    const auditPackIdSet = new Set<string>(OBEE_ACADEMY_STARTER_QUEUE_IDS);
    const currentItems = queueItemsRef.current;

    const isObeeQueueItem = (item: ContentQueueItem): boolean => {
      const b = item.brandName.trim().toLowerCase();
      return b.includes('obeeacademy') || b.includes('obee academy');
    };

    const isScheduledOrPublished = (item: ContentQueueItem): boolean =>
      item.status === 'Scheduled' ||
      item.status === 'Published' ||
      Boolean(item.cloudScheduleMessageId) ||
      Boolean(item.autoPublishEnabled);

    const itemsToDelete = currentItems.filter(
      (item) =>
        isObeeQueueItem(item) &&
        !isScheduledOrPublished(item) &&
        !auditPackIdSet.has(item.id)
    );
    const deleteIdSet = new Set(itemsToDelete.map((it) => it.id));

    for (const id of deleteIdSet) {
      const pending = debouncedTimersRef.current.get(`queue:${id}`);
      if (pending) {
        window.clearTimeout(pending.timerId);
        debouncedTimersRef.current.delete(`queue:${id}`);
      }
      pendingQueueUpdatesRef.current.delete(id);
      lastSyncedQueueItemRef.current.delete(id);
    }

    const keptItems = currentItems.filter((item) => !deleteIdSet.has(item.id));
    const keptIds = new Set(keptItems.map((it) => it.id));
    const missingAuditItems = buildObeeAcademyAuditRecommendedQueue(obeeBrand.brandName).filter(
      (it) => !keptIds.has(it.id)
    );

    if (itemsToDelete.length === 0 && missingAuditItems.length === 0) {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
      return;
    }

    const nextQueue = [...missingAuditItems, ...keptItems];
    queueItemsRef.current = nextQueue;
    setQueueItems(nextQueue);

    if (cloudUser && isOwnWorkspace) {
      obeeAuditSyncInFlightRef.current = storageKey;
      const tokens = missingAuditItems.map((it) => ({
        id: it.id,
        token: registerPendingQueueUpdate(it),
      }));
      runImmediateCloudWrite(async (uid) => {
        try {
          if (itemsToDelete.length > 0) {
            await deleteCloudQueueItems(
              uid,
              itemsToDelete.map((it) => it.id)
            );
          }
          if (missingAuditItems.length > 0) {
            await insertCloudQueueItemsIfMissing(uid, missingAuditItems);
            missingAuditItems.forEach((it) => lastSyncedQueueItemRef.current.set(it.id, it));
          }
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          markCloudSyncedIfIdle();
        } catch (err) {
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          console.error('obee Academy Audit queue replacement sync error:', err);
        } finally {
          if (obeeAuditSyncInFlightRef.current === storageKey) {
            obeeAuditSyncInFlightRef.current = null;
          }
        }
      });
    } else {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [brands, cloudQueueHydrated, cloudStatus, cloudUser, effectiveWorkspaceId, isOwnWorkspace]);

  // One-time non-destructive insertion of the 3 follow-up Audit-Recommended @obeeacademy contents
  // (AUDIT #4 Before-After Kemasan, AUDIT #5 Framework Laporan Keuangan 1 Halaman + FINANSIAL,
  //  AUDIT #6 Reels 9:16 Praktisi POV Behind-the-Lens + Live Class).
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;
    const obeeBrand = brands.find((b) => {
      const n = b.brandName.trim().toLowerCase();
      return (
        b.id === OBEE_ACADEMY_BRAND_ID ||
        n.includes('obeeacademy') ||
        n.includes('obee academy')
      );
    });
    if (!obeeBrand) return;

    const storageKey = `marketeam_obee_audit_part2_v1:${effectiveWorkspaceId || 'local'}`;
    if (obeeAuditPart2SyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    const existingIds = new Set(queueItemsRef.current.map((q) => q.id));
    const missingPart2 = buildObeeAcademyAuditPart2Queue(obeeBrand.brandName).filter(
      (it) => !existingIds.has(it.id)
    );

    if (missingPart2.length === 0) {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
      return;
    }

    const nextQueue = [...queueItemsRef.current, ...missingPart2];
    queueItemsRef.current = nextQueue;
    setQueueItems(nextQueue);

    if (cloudUser && isOwnWorkspace) {
      obeeAuditPart2SyncInFlightRef.current = storageKey;
      const tokens = missingPart2.map((it) => ({
        id: it.id,
        token: registerPendingQueueUpdate(it),
      }));
      runImmediateCloudWrite(async (uid) => {
        try {
          await insertCloudQueueItemsIfMissing(uid, missingPart2);
          missingPart2.forEach((it) => lastSyncedQueueItemRef.current.set(it.id, it));
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          markCloudSyncedIfIdle();
        } catch (err) {
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          console.error('obee Academy Audit Part 2 starter sync error:', err);
        } finally {
          if (obeeAuditPart2SyncInFlightRef.current === storageKey) {
            obeeAuditPart2SyncInFlightRef.current = null;
          }
        }
      });
    } else {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [brands, cloudQueueHydrated, cloudStatus, cloudUser, effectiveWorkspaceId, isOwnWorkspace]);

  // One-time safe upgrade of AUDIT #1 (only if still unscheduled & unpublished) to Opsi 1:
  // Honest Garvinoes Watch Co. Katalog Polos vs Lighting Berdimensi with the 4 real studio photos pre-attached.
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;
    const obeeBrand = brands.find((b) => {
      const n = b.brandName.trim().toLowerCase();
      return (
        b.id === OBEE_ACADEMY_BRAND_ID ||
        n.includes('obeeacademy') ||
        n.includes('obee academy')
      );
    });
    if (!obeeBrand) return;

    const storageKey = `marketeam_obee_audit1_garvinoes_v2:${effectiveWorkspaceId || 'local'}`;
    if (obeeAudit1GarvinoesSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    const upgradedAudit1 = buildObeeAcademyAuditRecommendedQueue(obeeBrand.brandName)[0];
    if (!upgradedAudit1) return;

    const existing = queueItemsRef.current.find((q) => q.id === upgradedAudit1.id);
    if (
      !existing ||
      existing.status === 'Scheduled' ||
      existing.status === 'Published' ||
      Boolean(existing.cloudScheduleMessageId) ||
      Boolean(existing.autoPublishEnabled)
    ) {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
      return;
    }

    const nextQueue = queueItemsRef.current.map((q) =>
      q.id === upgradedAudit1.id ? upgradedAudit1 : q
    );
    queueItemsRef.current = nextQueue;
    setQueueItems(nextQueue);

    if (cloudUser && isOwnWorkspace) {
      obeeAudit1GarvinoesSyncInFlightRef.current = storageKey;
      const token = registerPendingQueueUpdate(upgradedAudit1);
      runImmediateCloudWrite(async (uid) => {
        try {
          await upsertCloudQueueItems(uid, [upgradedAudit1]);
          lastSyncedQueueItemRef.current.set(upgradedAudit1.id, upgradedAudit1);
          clearPendingQueueUpdate(upgradedAudit1.id, token);
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          markCloudSyncedIfIdle();
        } catch (err) {
          clearPendingQueueUpdate(upgradedAudit1.id, token);
          console.error('obee Academy AUDIT #1 Garvinoes upgrade sync error:', err);
        } finally {
          if (obeeAudit1GarvinoesSyncInFlightRef.current === storageKey) {
            obeeAudit1GarvinoesSyncInFlightRef.current = null;
          }
        }
      });
    } else {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [brands, cloudQueueHydrated, cloudStatus, cloudUser, effectiveWorkspaceId, isOwnWorkspace]);

  // One-time non-destructive insertion of AUDIT #7 (GNFI 2021 & Warta Jatim 2023 B2B media proof carousel).
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;
    const obeeBrand = brands.find((b) => {
      const n = b.brandName.trim().toLowerCase();
      return (
        b.id === OBEE_ACADEMY_BRAND_ID ||
        n.includes('obeeacademy') ||
        n.includes('obee academy')
      );
    });
    if (!obeeBrand) return;

    const storageKey = `marketeam_obee_audit_media_b2b_v1:${effectiveWorkspaceId || 'local'}`;
    if (obeeAuditMediaB2bSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    const existingIds = new Set(queueItemsRef.current.map((q) => q.id));
    const missingMediaItems = buildObeeAcademyAuditMediaB2bQueue(obeeBrand.brandName).filter(
      (it) => !existingIds.has(it.id)
    );

    if (missingMediaItems.length === 0) {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
      return;
    }

    const nextQueue = [...missingMediaItems, ...queueItemsRef.current];
    queueItemsRef.current = nextQueue;
    setQueueItems(nextQueue);

    if (cloudUser && isOwnWorkspace) {
      obeeAuditMediaB2bSyncInFlightRef.current = storageKey;
      const tokens = missingMediaItems.map((it) => ({
        id: it.id,
        token: registerPendingQueueUpdate(it),
      }));
      runImmediateCloudWrite(async (uid) => {
        try {
          await insertCloudQueueItemsIfMissing(uid, missingMediaItems);
          missingMediaItems.forEach((it) => lastSyncedQueueItemRef.current.set(it.id, it));
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          markCloudSyncedIfIdle();
        } catch (err) {
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          console.error('obee Academy AUDIT #7 media B2B sync error:', err);
        } finally {
          if (obeeAuditMediaB2bSyncInFlightRef.current === storageKey) {
            obeeAuditMediaB2bSyncInFlightRef.current = null;
          }
        }
      });
    } else {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [brands, cloudQueueHydrated, cloudStatus, cloudUser, effectiveWorkspaceId, isOwnWorkspace]);

  // One-time non-destructive upgrade of AUDIT #7 to embed the real MJC Jawa Timur 2023 Best Mentor award photo
  // (never modifies Scheduled, Published, or auto-publish items).
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;
    const obeeBrand = brands.find((b) => {
      const n = b.brandName.trim().toLowerCase();
      return (
        b.id === OBEE_ACADEMY_BRAND_ID ||
        n.includes('obeeacademy') ||
        n.includes('obee academy')
      );
    });
    if (!obeeBrand) return;

    const storageKey = `marketeam_obee_audit7_mjc_photo_v1:${effectiveWorkspaceId || 'local'}`;
    if (obeeAudit7MjcPhotoSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    const upgradedAudit7 = buildObeeAcademyAuditMediaB2bQueue(obeeBrand.brandName)[0];
    if (!upgradedAudit7) return;

    const existing = queueItemsRef.current.find((q) => q.id === upgradedAudit7.id);
    if (!existing) return;
    if (
      existing.status === 'Scheduled' ||
      existing.status === 'Published' ||
      Boolean(existing.cloudScheduleMessageId) ||
      Boolean(existing.autoPublishEnabled)
    ) {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
      return;
    }

    const nextQueue = queueItemsRef.current.map((q) =>
      q.id === upgradedAudit7.id ? upgradedAudit7 : q
    );
    queueItemsRef.current = nextQueue;
    setQueueItems(nextQueue);

    if (cloudUser && isOwnWorkspace) {
      obeeAudit7MjcPhotoSyncInFlightRef.current = storageKey;
      const token = registerPendingQueueUpdate(upgradedAudit7);
      runImmediateCloudWrite(async (uid) => {
        try {
          await upsertCloudQueueItems(uid, [upgradedAudit7]);
          lastSyncedQueueItemRef.current.set(upgradedAudit7.id, upgradedAudit7);
          clearPendingQueueUpdate(upgradedAudit7.id, token);
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          markCloudSyncedIfIdle();
        } catch (err) {
          clearPendingQueueUpdate(upgradedAudit7.id, token);
          console.error('obee Academy AUDIT #7 MJC photo upgrade sync error:', err);
        } finally {
          if (obeeAudit7MjcPhotoSyncInFlightRef.current === storageKey) {
            obeeAudit7MjcPhotoSyncInFlightRef.current = null;
          }
        }
      });
    } else {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [brands, cloudQueueHydrated, cloudStatus, cloudUser, effectiveWorkspaceId, isOwnWorkspace]);

  // One-time non-destructive insertion of #10 (MJC Jawa Timur 2023 Best Mentor · IG Collab @lalumahendra × @obeeacademy)
  // into Lalu Mahendra's Content Queue.
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;

    const existingBrand = brands.find((b) => isLaluMahendraBrand(b));
    if (!existingBrand) return;

    const storageKey = `marketeam_lalu_mjc_award_collab_v1:${effectiveWorkspaceId || 'local'}`;
    if (laluMjcAwardCollabSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    const collabItem = buildLaluMahendraMjcAwardCollabItem(existingBrand.brandName);
    if (queueItemsRef.current.some((q) => q.id === collabItem.id)) {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
      return;
    }

    const nextQueue = [collabItem, ...queueItemsRef.current];
    queueItemsRef.current = nextQueue;
    setQueueItems(nextQueue);

    if (cloudUser && isOwnWorkspace) {
      laluMjcAwardCollabSyncInFlightRef.current = storageKey;
      const token = registerPendingQueueUpdate(collabItem);
      runImmediateCloudWrite(async (uid) => {
        try {
          await insertCloudQueueItemsIfMissing(uid, [collabItem]);
          lastSyncedQueueItemRef.current.set(collabItem.id, collabItem);
          clearPendingQueueUpdate(collabItem.id, token);
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          markCloudSyncedIfIdle();
        } catch (err) {
          clearPendingQueueUpdate(collabItem.id, token);
          console.error('Lalu Mahendra MJC award collab carousel sync error:', err);
        } finally {
          if (laluMjcAwardCollabSyncInFlightRef.current === storageKey) {
            laluMjcAwardCollabSyncInFlightRef.current = null;
          }
        }
      });
    } else {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [brands, cloudQueueHydrated, cloudStatus, cloudUser, effectiveWorkspaceId, isOwnWorkspace]);

  // One-time non-destructive upgrade of the personal Founder Kreatif / Lalu Mahendra Brand Brain
  // to Lalu Mahendra's verified Master Context Profile + insertion of Phase-1 Signal Phase & IG Story Highlight queue items.
  const laluMahendraSyncInFlightRef = useRef<string | null>(null);
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;

    const existingBrand = brands.find((b) => isLaluMahendraBrand(b));
    if (!existingBrand) return;

    const storageKey = `marketeam_lalu_mahendra_upgrade_v30:${effectiveWorkspaceId || 'local'}`;
    if (laluMahendraSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    const shouldUpgradeBrand = needsLaluMahendraUpgrade(existingBrand);
    const targetBrand = shouldUpgradeBrand
      ? applyLaluMahendraUpgrade(existingBrand)
      : existingBrand;

    const oldBrandName = existingBrand.brandName.trim();
    const updatedOldItemsMap = new Map<string, ContentQueueItem>();
    for (const q of queueItemsRef.current) {
      let nextItem: ContentQueueItem | null = null;
      if (
        shouldUpgradeBrand &&
        oldBrandName &&
        oldBrandName !== targetBrand.brandName &&
        q.brandName.trim().toLowerCase() === oldBrandName.toLowerCase()
      ) {
        nextItem = {
          ...q,
          brandName: targetBrand.brandName,
          updatedAt: new Date().toISOString(),
        };
      }
      const patched = patchLaluMahendraOperationalWording(nextItem ?? q);
      if (patched) {
        nextItem = patched;
      }
      const upgradedCarousel5 = upgradeLaluMahendraCarousel5Draft(nextItem ?? q);
      if (upgradedCarousel5) {
        nextItem = upgradedCarousel5;
      }
      const upgradedReels1 = upgradeLaluMahendraReels1Draft(nextItem ?? q);
      if (upgradedReels1) {
        nextItem = upgradedReels1;
      }
      if (nextItem) {
        updatedOldItemsMap.set(q.id, nextItem);
      }
    }
    const renamedOldItems = Array.from(updatedOldItemsMap.values());
    const renamedById = updatedOldItemsMap;

    const existingIds = new Set(queueItemsRef.current.map((q) => q.id));
    const missingItems = buildLaluMahendraStarterQueue(targetBrand.brandName).filter(
      (it) => !existingIds.has(it.id)
    );

    if (!shouldUpgradeBrand && renamedOldItems.length === 0 && missingItems.length === 0) {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
      return;
    }

    if (shouldUpgradeBrand) {
      setBrands((prev) => prev.map((b) => (b.id === targetBrand.id ? targetBrand : b)));
    }

    if (renamedOldItems.length > 0 || missingItems.length > 0) {
      const updatedExistingQueue =
        renamedById.size > 0
          ? queueItemsRef.current.map((q) => renamedById.get(q.id) ?? q)
          : queueItemsRef.current;
      const nextQueue = [...missingItems, ...updatedExistingQueue];
      queueItemsRef.current = nextQueue;
      setQueueItems(nextQueue);
    }

    if (cloudUser && isOwnWorkspace) {
      laluMahendraSyncInFlightRef.current = storageKey;
      const brandToken = shouldUpgradeBrand ? registerPendingBrandUpsert(targetBrand) : null;
      const renamedTokens = renamedOldItems.map((it) => ({
        id: it.id,
        token: registerPendingQueueUpdate(it),
      }));
      const missingTokens = missingItems.map((it) => ({
        id: it.id,
        token: registerPendingQueueUpdate(it),
      }));

      runImmediateCloudWrite(async (uid) => {
        try {
          if (shouldUpgradeBrand) {
            await upsertCloudBrand(uid, targetBrand);
          }
          if (brandToken !== null) clearPendingBrandUpsert(targetBrand.id, brandToken);

          if (renamedOldItems.length > 0) {
            await upsertCloudQueueItems(uid, renamedOldItems);
            renamedOldItems.forEach((it) => lastSyncedQueueItemRef.current.set(it.id, it));
          }
          renamedTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));

          if (missingItems.length > 0) {
            await insertCloudQueueItemsIfMissing(uid, missingItems);
            missingItems.forEach((it) => lastSyncedQueueItemRef.current.set(it.id, it));
          }
          missingTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));

          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          markCloudSyncedIfIdle();
        } catch (err) {
          if (brandToken !== null) clearPendingBrandUpsert(targetBrand.id, brandToken);
          renamedTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          missingTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          console.error('Lalu Mahendra starter queue sync error:', err);
        } finally {
          if (laluMahendraSyncInFlightRef.current === storageKey) {
            laluMahendraSyncInFlightRef.current = null;
          }
        }
      });
    } else {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [brands, cloudQueueHydrated, cloudStatus, cloudUser, effectiveWorkspaceId, isOwnWorkspace]);

  // One-time non-destructive insertion of the 10-episode MARKETEAM SaaS Reels & Carousel series
  // into Lalu Mahendra's Content Queue (synced to Cloud Firestore via insertCloudQueueItemsIfMissing).
  const laluSaasSeriesSyncInFlightRef = useRef<string | null>(null);
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;

    const existingBrand = brands.find((b) => isLaluMahendraBrand(b));
    if (!existingBrand) return;

    const storageKey = `marketeam_lalu_saas_series_v1:${effectiveWorkspaceId || 'local'}`;
    if (laluSaasSeriesSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    let cancelled = false;
    let writeStarted = false;
    laluSaasSeriesSyncInFlightRef.current = storageKey;

    void import('./lib/marketeamSaasSeriesPack')
      .then(({ buildMarketeamSaasSeriesQueue }) => {
        if (cancelled) return;
        const seriesItems = buildMarketeamSaasSeriesQueue({
          brandName: existingBrand.brandName,
          billingConfig,
        });
        const existingIds = new Set(queueItemsRef.current.map((q) => q.id));
        const missingItems = seriesItems.filter((it) => !existingIds.has(it.id));

        if (missingItems.length === 0) {
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          if (laluSaasSeriesSyncInFlightRef.current === storageKey) {
            laluSaasSeriesSyncInFlightRef.current = null;
          }
          return;
        }

        const nextQueue = [...missingItems, ...queueItemsRef.current];
        queueItemsRef.current = nextQueue;
        setQueueItems(nextQueue);

        if (cloudUser && isOwnWorkspace) {
          writeStarted = true;
          const missingTokens = missingItems.map((it) => ({
            id: it.id,
            token: registerPendingQueueUpdate(it),
          }));

          runImmediateCloudWrite(async (uid) => {
            try {
              await insertCloudQueueItemsIfMissing(uid, missingItems);
              missingItems.forEach((it) => lastSyncedQueueItemRef.current.set(it.id, it));
              missingTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
              try {
                window.localStorage.setItem(storageKey, '1');
              } catch {
                // ignore storage errors
              }
              markCloudSyncedIfIdle();
            } catch (err) {
              missingTokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
              console.error('MARKETEAM SaaS series queue sync error:', err);
            } finally {
              if (laluSaasSeriesSyncInFlightRef.current === storageKey) {
                laluSaasSeriesSyncInFlightRef.current = null;
              }
            }
          });
        } else {
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          if (laluSaasSeriesSyncInFlightRef.current === storageKey) {
            laluSaasSeriesSyncInFlightRef.current = null;
          }
        }
      })
      .catch((err) => {
        console.error('Failed to load MARKETEAM SaaS series pack:', err);
        if (laluSaasSeriesSyncInFlightRef.current === storageKey) {
          laluSaasSeriesSyncInFlightRef.current = null;
        }
      });

    return () => {
      cancelled = true;
      if (!writeStarted && laluSaasSeriesSyncInFlightRef.current === storageKey) {
        laluSaasSeriesSyncInFlightRef.current = null;
      }
    };
  }, [
    billingConfig,
    brands,
    cloudQueueHydrated,
    cloudStatus,
    cloudUser,
    effectiveWorkspaceId,
    isOwnWorkspace,
  ]);

  // One-time non-destructive insertion of the MARKETEAM warm-up Threads story (6 posts)
  // into Lalu Mahendra's Content Queue (channel: Threads) & Cloud Firestore.
  const laluWarmupThreadsSyncInFlightRef = useRef<string | null>(null);
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;

    const existingBrand = brands.find((b) => isLaluMahendraBrand(b));
    if (!existingBrand) return;

    const storageKey = `marketeam_lalu_warmup_threads_v1:${effectiveWorkspaceId || 'local'}`;
    if (laluWarmupThreadsSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    let cancelled = false;
    let writeStarted = false;
    laluWarmupThreadsSyncInFlightRef.current = storageKey;

    void import('./lib/marketeamSaasSeriesPack')
      .then(({ buildMarketeamWarmupThreadsItem }) => {
        if (cancelled) return;
        const warmupItem = buildMarketeamWarmupThreadsItem({
          brandName: existingBrand.brandName,
        });
        const alreadyExists = queueItemsRef.current.some((q) => q.id === warmupItem.id);

        if (alreadyExists) {
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          if (laluWarmupThreadsSyncInFlightRef.current === storageKey) {
            laluWarmupThreadsSyncInFlightRef.current = null;
          }
          return;
        }

        const nextQueue = [warmupItem, ...queueItemsRef.current];
        queueItemsRef.current = nextQueue;
        setQueueItems(nextQueue);

        if (cloudUser && isOwnWorkspace) {
          writeStarted = true;
          const token = registerPendingQueueUpdate(warmupItem);

          runImmediateCloudWrite(async (uid) => {
            try {
              await insertCloudQueueItemsIfMissing(uid, [warmupItem]);
              lastSyncedQueueItemRef.current.set(warmupItem.id, warmupItem);
              clearPendingQueueUpdate(warmupItem.id, token);
              try {
                window.localStorage.setItem(storageKey, '1');
              } catch {
                // ignore storage errors
              }
              markCloudSyncedIfIdle();
            } catch (err) {
              clearPendingQueueUpdate(warmupItem.id, token);
              console.error('MARKETEAM warm-up Threads sync error:', err);
            } finally {
              if (laluWarmupThreadsSyncInFlightRef.current === storageKey) {
                laluWarmupThreadsSyncInFlightRef.current = null;
              }
            }
          });
        } else {
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          if (laluWarmupThreadsSyncInFlightRef.current === storageKey) {
            laluWarmupThreadsSyncInFlightRef.current = null;
          }
        }
      })
      .catch((err) => {
        console.error('Failed to load MARKETEAM warm-up Threads item:', err);
        if (laluWarmupThreadsSyncInFlightRef.current === storageKey) {
          laluWarmupThreadsSyncInFlightRef.current = null;
        }
      });

    return () => {
      cancelled = true;
      if (!writeStarted && laluWarmupThreadsSyncInFlightRef.current === storageKey) {
        laluWarmupThreadsSyncInFlightRef.current = null;
      }
    };
  }, [
    brands,
    cloudQueueHydrated,
    cloudStatus,
    cloudUser,
    effectiveWorkspaceId,
    isOwnWorkspace,
  ]);

  // One-time non-destructive insertion of the complete MARKETEAM product demo video item
  // (ready for 1-click obeeMotion explainer + Teleprompter HP screen recording) into Lalu Mahendra's queue.
  const laluDemoVideoSyncInFlightRef = useRef<string | null>(null);
  useEffect(() => {
    const isReady = !cloudUser || (isOwnWorkspace && cloudStatus === 'synced' && cloudQueueHydrated);
    if (!isReady) return;

    const existingBrand = brands.find((b) => isLaluMahendraBrand(b));
    if (!existingBrand) return;

    const storageKey = `marketeam_lalu_demo_video_v1:${effectiveWorkspaceId || 'local'}`;
    if (laluDemoVideoSyncInFlightRef.current === storageKey) return;
    try {
      if (window.localStorage.getItem(storageKey) === '1') return;
    } catch {
      // ignore storage errors
    }

    let cancelled = false;
    let writeStarted = false;
    laluDemoVideoSyncInFlightRef.current = storageKey;

    void import('./lib/marketeamSaasSeriesPack')
      .then(({ buildMarketeamDemoVideoItem }) => {
        if (cancelled) return;
        const demoItem = buildMarketeamDemoVideoItem({
          brandName: existingBrand.brandName,
          billingConfig,
        });
        const alreadyExists = queueItemsRef.current.some((q) => q.id === demoItem.id);

        if (alreadyExists) {
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          if (laluDemoVideoSyncInFlightRef.current === storageKey) {
            laluDemoVideoSyncInFlightRef.current = null;
          }
          return;
        }

        const nextQueue = [demoItem, ...queueItemsRef.current];
        queueItemsRef.current = nextQueue;
        setQueueItems(nextQueue);

        if (cloudUser && isOwnWorkspace) {
          writeStarted = true;
          const token = registerPendingQueueUpdate(demoItem);

          runImmediateCloudWrite(async (uid) => {
            try {
              await insertCloudQueueItemsIfMissing(uid, [demoItem]);
              lastSyncedQueueItemRef.current.set(demoItem.id, demoItem);
              clearPendingQueueUpdate(demoItem.id, token);
              try {
                window.localStorage.setItem(storageKey, '1');
              } catch {
                // ignore storage errors
              }
              markCloudSyncedIfIdle();
            } catch (err) {
              clearPendingQueueUpdate(demoItem.id, token);
              console.error('MARKETEAM demo video sync error:', err);
            } finally {
              if (laluDemoVideoSyncInFlightRef.current === storageKey) {
                laluDemoVideoSyncInFlightRef.current = null;
              }
            }
          });
        } else {
          try {
            window.localStorage.setItem(storageKey, '1');
          } catch {
            // ignore storage errors
          }
          if (laluDemoVideoSyncInFlightRef.current === storageKey) {
            laluDemoVideoSyncInFlightRef.current = null;
          }
        }
      })
      .catch((err) => {
        console.error('Failed to load MARKETEAM demo video item:', err);
        if (laluDemoVideoSyncInFlightRef.current === storageKey) {
          laluDemoVideoSyncInFlightRef.current = null;
        }
      });

    return () => {
      cancelled = true;
      if (!writeStarted && laluDemoVideoSyncInFlightRef.current === storageKey) {
        laluDemoVideoSyncInFlightRef.current = null;
      }
    };
  }, [
    billingConfig,
    brands,
    cloudQueueHydrated,
    cloudStatus,
    cloudUser,
    effectiveWorkspaceId,
    isOwnWorkspace,
  ]);

  function handleDeleteBrand(id: string) {
    if (!guardCanEdit(true)) return;
    let nextActiveId = activeBrandId;
    setBrands((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (next.length > 0 && activeBrandId === id) {
        nextActiveId = next[0].id;
        setActiveBrandId(nextActiveId);
        pendingCloudActiveBrandRef.current = nextActiveId;
      }
      return next;
    });
    runImmediateCloudWrite(async (uid) => {
      await deleteCloudBrand(uid, id);
      if (nextActiveId !== id) {
        await saveCloudWorkspaceMeta(uid, {
          activeBrandId: nextActiveId,
          workspaceName: ownWorkspaceName,
          webhookProfiles: latestBundleRef.current.webhookProfiles,
          webhookLogs: latestBundleRef.current.webhookLogs,
        });
      }
    });
  }

  function handleUpsertCampaign(kit: CampaignKit) {
    if (!guardCanEdit(false)) return;
    setCampaigns((prev) => {
      const exists = prev.some((c) => c.id === kit.id);
      if (exists) {
        return prev.map((c) => (c.id === kit.id ? kit : c));
      }
      return [kit, ...prev];
    });
    runImmediateCloudWrite((wsId) => upsertCloudCampaign(wsId, kit));
  }

  function normalizeQueueTitleKey(raw: string): string {
    return raw
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  function normalizeQueueChannelBucket(raw: string): string {
    const v = raw.toLowerCase().trim();
    if (!v) return '';
    if (v.includes('reel') || v.includes('tiktok') || v.includes('short')) return 'short_video';
    if (v.includes('youtube')) return 'youtube';
    if (v.includes('blog') || v.includes('seo') || v.includes('website') || v.includes('artikel')) {
      return 'article';
    }
    if (v.includes('whatsapp') || v.includes('wa')) return 'whatsapp';
    if (v.includes('instagram') || /^ig\b/.test(v)) return 'instagram';
    return v.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  function isIntentionalNewDraftTitle(title: string): boolean {
    const trimmed = title.trim();
    return /\(salinan\)$/i.test(trimmed) || /^draft konten baru\b/i.test(trimmed);
  }

  async function handleInsertMarketeamSaasSeries(): Promise<{
    added: number;
    skipped: number;
    brandName: string;
    blocked?: boolean;
  }> {
    if (!guardCanEdit(false)) {
      return { added: 0, skipped: 0, brandName: 'Lalu Mahendra', blocked: true };
    }

    const { buildMarketeamSaasSeriesQueue } = await import('./lib/marketeamSaasSeriesPack');
    const laluBrand = brands.find((b) => isLaluMahendraBrand(b));
    const targetBrandName = laluBrand?.brandName || 'Lalu Mahendra';
    const seriesItems = buildMarketeamSaasSeriesQueue({
      brandName: targetBrandName,
      billingConfig,
    });

    const existingIds = new Set(queueItemsRef.current.map((item) => item.id));
    const missingItems = seriesItems.filter((item) => !existingIds.has(item.id));

    if (missingItems.length > 0) {
      handleAddQueueItems(missingItems);
    }
    if (laluBrand) {
      handleSelectBrand(laluBrand.id, false);
    }

    const skipped = seriesItems.length - missingItems.length;
    if (missingItems.length > 0) {
      notify(
        skipped > 0
          ? `${missingItems.length} episode seri MARKETEAM SaaS ditambahkan ke Content Queue ${targetBrandName} (${skipped} sudah ada — aman tanpa menimpa).`
          : `10 episode seri MARKETEAM SaaS (5 Reels + 5 Carousel) masuk ke Content Queue ${targetBrandName}!`
      );
    } else {
      notify(
        `Seluruh 10 episode seri MARKETEAM SaaS sudah ada di Content Queue ${targetBrandName}.`
      );
    }

    return {
      added: missingItems.length,
      skipped,
      brandName: targetBrandName,
    };
  }

  function handleAddQueueItems(items: ContentQueueItem[]) {
    if (!guardCanEdit(false) || items.length === 0) return;

    const nowIso = new Date().toISOString();
    const workingList = [...queueItemsRef.current];
    const newlyAdded: ContentQueueItem[] = [];
    const toPersist: ContentQueueItem[] = [];

    for (const incoming of items) {
      const incomingTitleKey = normalizeQueueTitleKey(incoming.title);
      const incomingBrandLower = incoming.brandName.trim().toLowerCase();
      const incomingChannelBucket = normalizeQueueChannelBucket(incoming.channel);
      const allowLogicalMatch =
        incomingTitleKey.length >= 6 && !isIntentionalNewDraftTitle(incoming.title);

      let matchIdx = workingList.findIndex((existing) => existing.id === incoming.id);
      if (matchIdx === -1 && allowLogicalMatch) {
        matchIdx = workingList.findIndex((existing) => {
          if (existing.brandName.trim().toLowerCase() !== incomingBrandLower) return false;
          if (normalizeQueueTitleKey(existing.title) !== incomingTitleKey) return false;
          return normalizeQueueChannelBucket(existing.channel) === incomingChannelBucket;
        });
      }

      if (matchIdx !== -1) {
        const existing = workingList[matchIdx];
        const merged: ContentQueueItem = {
          ...existing,
          campaignId: incoming.campaignId || existing.campaignId,
          brandName: incoming.brandName || existing.brandName,
          title: incoming.title || existing.title,
          agentSource: incoming.agentSource || existing.agentSource,
          channel: incoming.channel || existing.channel,
          contentType: incoming.contentType || existing.contentType,
          body: incoming.body,
          metadataSummary: incoming.metadataSummary || existing.metadataSummary,
          mediaType:
            existing.videoUrl || (existing.carouselImageUrls && existing.carouselImageUrls.length > 0)
              ? existing.mediaType
              : incoming.mediaType ?? existing.mediaType,
          imageUrl: existing.imageUrl || incoming.imageUrl,
          imageAspectRatio: existing.imageAspectRatio || incoming.imageAspectRatio,
          carouselImageUrls:
            existing.carouselImageUrls && existing.carouselImageUrls.length > 0
              ? existing.carouselImageUrls
              : incoming.carouselImageUrls,
          visualDraft: existing.visualDraft ?? incoming.visualDraft,
          videoUrl: existing.videoUrl || incoming.videoUrl,
          videoDurationSec: existing.videoDurationSec ?? incoming.videoDurationSec,
          publishTargets: existing.publishTargets ?? incoming.publishTargets,
          tiktokCaption: existing.tiktokCaption || incoming.tiktokCaption,
          leadCtaKeyword: existing.leadCtaKeyword || incoming.leadCtaKeyword,
          scheduledFor: existing.scheduledFor || incoming.scheduledFor,
          scheduledTime: existing.scheduledTime || incoming.scheduledTime,
          revisionCount: Math.max(existing.revisionCount + 1, incoming.revisionCount),
          updatedAt: nowIso,
        };
        workingList[matchIdx] = merged;
        toPersist.push(merged);
      } else {
        const freshItem: ContentQueueItem = {
          ...incoming,
          updatedAt: incoming.updatedAt || nowIso,
        };
        workingList.unshift(freshItem);
        newlyAdded.push(freshItem);
        toPersist.push(freshItem);
      }
    }

    const updatedCount = toPersist.length - newlyAdded.length;
    queueItemsRef.current = workingList;
    setQueueItems(workingList);
    if (cloudUser && cloudIdentity.isVerified && effectiveWorkspaceId) {
      const targetWs = effectiveWorkspaceId;
      const tokens = toPersist.map((it) => ({
        id: it.id,
        token: registerPendingQueueUpdate(it),
      }));
      setCloudStatus('syncing');
      void upsertCloudQueueItems(targetWs, toPersist)
        .then(() => {
          toPersist.forEach((it) => lastSyncedQueueItemRef.current.set(it.id, it));
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          markCloudSyncedIfIdle();
        })
        .catch((err) => {
          tokens.forEach(({ id, token }) => clearPendingQueueUpdate(id, token));
          const msg = formatCloudErrorMessage(err);
          console.error('Cloud sync add queue items error:', err);
          setCloudStatus('error');
          setCloudError(msg);
          notify(`Gagal menyimpan konten baru ke Cloud: ${msg}`);
        });
    }
    if (updatedCount > 0 && newlyAdded.length === 0) {
      // Keep toast feedback honest if a caller already showed generic add toast
      window.setTimeout(() => {
        notify(
          updatedCount === 1
            ? 'Pembaruan disimpan ke konten yang sudah ada di Content Queue (tanpa duplikat).'
            : `${updatedCount} konten yang sudah ada di Content Queue berhasil diperbarui (tanpa duplikat).`
        );
      }, 60);
    }
  }

  function registerPendingQueueUpdate(item: ContentQueueItem): number {
    const token = (pendingQueueTokenRef.current += 1);
    pendingQueueUpdatesRef.current.set(item.id, {
      item,
      token,
      expiresAt: Date.now() + 15_000,
    });
    return token;
  }

  function clearPendingQueueUpdate(itemId: string, token: number) {
    const current = pendingQueueUpdatesRef.current.get(itemId);
    if (current && current.token === token) {
      pendingQueueUpdatesRef.current.delete(itemId);
    }
  }

  function handleUpdateQueueItem(updated: ContentQueueItem) {
    if (!guardCanEdit(false)) return;
    const prevItem = queueItemsRef.current.find((it) => it.id === updated.id);
    const shouldFlushImmediately =
      updated.status !== prevItem?.status ||
      updated.scheduledFor !== prevItem?.scheduledFor ||
      updated.scheduledTime !== prevItem?.scheduledTime ||
      updated.autoPublishEnabled !== prevItem?.autoPublishEnabled ||
      updated.publishedAt !== prevItem?.publishedAt ||
      updated.approvalState !== prevItem?.approvalState ||
      updated.visualDraft?.savedAt !== prevItem?.visualDraft?.savedAt ||
      updated.imageUrl !== prevItem?.imageUrl ||
      (updated.carouselImageUrls?.join('|') ?? '') !==
        (prevItem?.carouselImageUrls?.join('|') ?? '');

    const nextQueue = queueItemsRef.current.map((item) =>
      item.id === updated.id ? updated : item
    );
    queueItemsRef.current = nextQueue;
    setQueueItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    if (cloudUser && cloudIdentity.isVerified && effectiveWorkspaceId) {
      const targetWs = effectiveWorkspaceId;
      const token = registerPendingQueueUpdate(updated);
      const executeWrite = async () => {
        // Always diff against the true last Firestore-committed baseline so multi-field edits
        // within the 450ms debounce window never drop earlier changed fields.
        const baselinePrevItem = lastSyncedQueueItemRef.current.get(updated.id) ?? prevItem;
        try {
          setCloudStatus('syncing');
          await syncCloudQueueItemUpdate(targetWs, updated, baselinePrevItem);
          lastSyncedQueueItemRef.current.set(updated.id, updated);
          clearPendingQueueUpdate(updated.id, token);
          markCloudSyncedIfIdle();
        } catch (err) {
          const isStillLatestPending =
            pendingQueueUpdatesRef.current.get(updated.id)?.token === token;
          clearPendingQueueUpdate(updated.id, token);
          if (isStillLatestPending && baselinePrevItem) {
            queueItemsRef.current = queueItemsRef.current.map((item) =>
              item.id === updated.id ? baselinePrevItem : item
            );
            setQueueItems((prev) =>
              prev.map((item) => (item.id === updated.id ? baselinePrevItem : item))
            );
          }
          const msg = formatCloudErrorMessage(err);
          console.error('Cloud sync queue update error:', err);
          setCloudStatus('error');
          setCloudError(msg);
          notify(`Gagal menyimpan perubahan ke Cloud: ${msg}`);
        }
      };

      if (shouldFlushImmediately) {
        const pending = debouncedTimersRef.current.get(`queue:${updated.id}`);
        if (pending) {
          window.clearTimeout(pending.timerId);
          debouncedTimersRef.current.delete(`queue:${updated.id}`);
        }
        void executeWrite();
      } else {
        scheduleDebouncedCloudWrite(`queue:${updated.id}`, executeWrite, 450);
      }
    }
  }

  function handleUpdateQueueItemImmediate(updated: ContentQueueItem) {
    if (!guardCanEdit(false)) return;
    const prevItem = queueItemsRef.current.find((it) => it.id === updated.id);
    const pending = debouncedTimersRef.current.get(`queue:${updated.id}`);
    if (pending) {
      window.clearTimeout(pending.timerId);
      debouncedTimersRef.current.delete(`queue:${updated.id}`);
    }
    queueItemsRef.current = queueItemsRef.current.map((item) =>
      item.id === updated.id ? updated : item
    );
    setQueueItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    if (cloudUser && cloudIdentity.isVerified && effectiveWorkspaceId) {
      const targetWs = effectiveWorkspaceId;
      const token = registerPendingQueueUpdate(updated);
      const baselinePrevItem = lastSyncedQueueItemRef.current.get(updated.id) ?? prevItem;
      setCloudStatus('syncing');
      void syncCloudQueueItemUpdate(targetWs, updated, baselinePrevItem)
        .then(() => {
          lastSyncedQueueItemRef.current.set(updated.id, updated);
          clearPendingQueueUpdate(updated.id, token);
          markCloudSyncedIfIdle();
        })
        .catch((err) => {
          const isStillLatestPending =
            pendingQueueUpdatesRef.current.get(updated.id)?.token === token;
          clearPendingQueueUpdate(updated.id, token);
          if (isStillLatestPending && baselinePrevItem) {
            queueItemsRef.current = queueItemsRef.current.map((item) =>
              item.id === updated.id ? baselinePrevItem : item
            );
            setQueueItems((prev) =>
              prev.map((item) => (item.id === updated.id ? baselinePrevItem : item))
            );
          }
          const msg = formatCloudErrorMessage(err);
          console.error('Cloud sync immediate queue update error:', err);
          setCloudStatus('error');
          setCloudError(msg);
          notify(`Gagal menyimpan perubahan ke Cloud: ${msg}`);
        });
    }
  }

  function handleSyncQueueVisualDraft(itemId: string, visualDraft: QueueVisualDraft) {
    if (effectiveWorkspaceRole === 'viewer' || isSubscriptionLocked) return;
    const existingItem = queueItemsRef.current.find((it) => it.id === itemId);
    if (!existingItem) return;
    const updatedItem: ContentQueueItem = {
      ...existingItem,
      visualDraft,
      updatedAt: new Date().toISOString(),
    };
    queueItemsRef.current = queueItemsRef.current.map((item) =>
      item.id === itemId ? updatedItem : item
    );
    setQueueItems((prev) => prev.map((item) => (item.id === itemId ? updatedItem : item)));
    if (cloudUser && cloudIdentity.isVerified && effectiveWorkspaceId) {
      const targetWs = effectiveWorkspaceId;
      const token = registerPendingQueueUpdate(updatedItem);
      setCloudStatus('syncing');
      void patchCloudQueueVisualDraft(targetWs, itemId, visualDraft, updatedItem)
        .then(() => {
          lastSyncedQueueItemRef.current.set(itemId, updatedItem);
          clearPendingQueueUpdate(itemId, token);
          markCloudSyncedIfIdle();
        })
        .catch((err) => {
          clearPendingQueueUpdate(itemId, token);
          const msg = formatCloudErrorMessage(err);
          console.error('Cloud sync visual draft error:', err);
          setCloudStatus('error');
          setCloudError(msg);
          notify(`Draft visual tersimpan lokal, namun gagal sinkron ke Cloud: ${msg}`);
        });
    }
  }

  function handleSyncDriveFolderId(folderId: string) {
    if (!cloudUser || !cloudIdentity.isVerified || !effectiveWorkspaceId || !isOwnWorkspace) return;
    void saveCloudDriveFolderId(effectiveWorkspaceId, folderId).catch((err) => {
      console.error('Cloud sync Drive folder error:', err);
    });
  }

  const autoSnapshotRunningRef = useRef(false);

  // Silent daily Cloud Queue auto-snapshot (1x/day WIB, strictly read-only on queue/*)
  useEffect(() => {
    if (
      !cloudQueueHydratedRef.current ||
      !cloudUser ||
      !cloudIdentity.isVerified ||
      !isOwnWorkspace ||
      !effectiveWorkspaceId ||
      isSubscriptionLocked ||
      queueItems.length === 0 ||
      autoSnapshotRunningRef.current
    ) {
      return;
    }

    const wibNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const todayWibYmd = `${wibNow.getUTCFullYear()}-${String(wibNow.getUTCMonth() + 1).padStart(
      2,
      '0'
    )}-${String(wibNow.getUTCDate()).padStart(2, '0')}`;
    const storageKey = `marketeam_queue_auto_snapshot_ymd:${effectiveWorkspaceId}`;

    try {
      if (localStorage.getItem(storageKey) === todayWibYmd) return;
    } catch {
      return;
    }

    autoSnapshotRunningRef.current = true;
    const snapshotTargetUid = effectiveWorkspaceId;
    const snapshotItems = queueItems;
    void saveCloudQueueSnapshot(snapshotTargetUid, snapshotItems, {
      trigger: 'auto-daily',
    })
      .then(() => {
        try {
          localStorage.setItem(storageKey, todayWibYmd);
        } catch {
          // ignore localStorage write errors
        }
      })
      .catch((err) => {
        console.warn('Auto-snapshot harian dilewati:', err);
      })
      .finally(() => {
        autoSnapshotRunningRef.current = false;
      });
  }, [
    cloudUser,
    cloudIdentity.isVerified,
    isOwnWorkspace,
    effectiveWorkspaceId,
    isSubscriptionLocked,
    queueItems,
  ]);

  function syncResearchMemoryToBrand(brandId: string, storeSnapshot: ResearchRadarStore) {
    const targetBrand = brands.find((b) => b.id === brandId);
    if (!targetBrand) return false;
    const memory = buildBrandResearchMemory({
      competitorReport: storeSnapshot.competitorGapByBrand[brandId],
      audienceReport: storeSnapshot.audienceVoiceByBrand[brandId],
      algorithmReports: storeSnapshot.algorithmByPlatform,
      playbook: storeSnapshot.playbook,
      existing: targetBrand.researchMemory,
    });
    if (!memory) return false;
    handleSaveBrand({
      ...targetBrand,
      researchMemory: memory,
    });
    return true;
  }

  function handleSyncAllBrandsResearchMemory(): number {
    if (!guardCanEdit(false)) return 0;
    let updatedCount = 0;
    for (const brand of brands) {
      if (syncResearchMemoryToBrand(brand.id, researchRadarStore)) {
        updatedCount += 1;
      }
    }
    return updatedCount;
  }

  function handleUpdateAlgorithmPlaybook(nextPlaybook: ActiveAlgorithmPlaybook) {
    if (!guardCanEdit(false)) return;
    const nextStore: ResearchRadarStore = {
      ...researchRadarStore,
      playbook: nextPlaybook,
    };
    setResearchRadarStore(nextStore);
    if (cloudUser && cloudIdentity.isVerified && effectiveWorkspaceId) {
      const targetWs = effectiveWorkspaceId;
      void saveCloudAlgorithmPlaybook(targetWs, nextPlaybook)
        .then(() => {
          setCloudStatus('synced');
          setCloudError(null);
        })
        .catch((err) => {
          console.error('Cloud sync algorithm playbook error:', err);
        });
    }
    syncResearchMemoryToBrand(activeBrand.id, nextStore);
  }

  function handleSaveAlgorithmReport(
    platform: AlgorithmRadarPlatform,
    report: AlgorithmRadarOutput
  ) {
    const nextStore: ResearchRadarStore = {
      ...researchRadarStore,
      algorithmByPlatform: {
        ...researchRadarStore.algorithmByPlatform,
        [platform]: report,
      },
    };
    setResearchRadarStore(nextStore);
    if (
      cloudUser &&
      cloudIdentity.isVerified &&
      effectiveWorkspaceId &&
      effectiveWorkspaceRole !== 'viewer' &&
      !isSubscriptionLocked
    ) {
      void upsertCloudResearchReport(effectiveWorkspaceId, {
        kind: 'algorithm',
        scopeKey: platform,
        brandId: activeBrand.id,
        payload: report,
      }).catch((err) => {
        console.error('Cloud sync algorithm report error:', err);
      });
    }
    if (effectiveWorkspaceRole !== 'viewer' && !isSubscriptionLocked) {
      syncResearchMemoryToBrand(activeBrand.id, nextStore);
    }
  }

  function handleSaveCompetitorReport(brandId: string, report: CompetitorGapOutput) {
    const nextStore: ResearchRadarStore = {
      ...researchRadarStore,
      competitorGapByBrand: {
        ...researchRadarStore.competitorGapByBrand,
        [brandId]: report,
      },
    };
    setResearchRadarStore(nextStore);
    if (
      cloudUser &&
      cloudIdentity.isVerified &&
      effectiveWorkspaceId &&
      effectiveWorkspaceRole !== 'viewer' &&
      !isSubscriptionLocked
    ) {
      void upsertCloudResearchReport(effectiveWorkspaceId, {
        kind: 'competitor_gap',
        scopeKey: brandId,
        brandId,
        payload: report,
      }).catch((err) => {
        console.error('Cloud sync competitor report error:', err);
      });
    }
    if (effectiveWorkspaceRole !== 'viewer' && !isSubscriptionLocked) {
      syncResearchMemoryToBrand(brandId, nextStore);
    }
  }

  function handleSaveAudienceReport(brandId: string, report: AudienceVoiceOutput) {
    const nextStore: ResearchRadarStore = {
      ...researchRadarStore,
      audienceVoiceByBrand: {
        ...researchRadarStore.audienceVoiceByBrand,
        [brandId]: report,
      },
    };
    setResearchRadarStore(nextStore);
    if (
      cloudUser &&
      cloudIdentity.isVerified &&
      effectiveWorkspaceId &&
      effectiveWorkspaceRole !== 'viewer' &&
      !isSubscriptionLocked
    ) {
      void upsertCloudResearchReport(effectiveWorkspaceId, {
        kind: 'audience_voice',
        scopeKey: brandId,
        brandId,
        payload: report,
      }).catch((err) => {
        console.error('Cloud sync audience voice report error:', err);
      });
    }
    if (effectiveWorkspaceRole !== 'viewer' && !isSubscriptionLocked) {
      syncResearchMemoryToBrand(brandId, nextStore);
    }
  }

  function handleDeleteQueueItem(id: string) {
    if (!guardCanEdit(false)) return;
    const target = queueItems.find((item) => item.id === id);
    if (target?.cloudScheduleMessageId) {
      void requestCancelCloudWebhookSchedule(target.cloudScheduleMessageId).catch(() => undefined);
    }
    const entry = debouncedTimersRef.current.get(`queue:${id}`);
    if (entry) {
      window.clearTimeout(entry.timerId);
      debouncedTimersRef.current.delete(`queue:${id}`);
    }
    pendingQueueUpdatesRef.current.delete(id);
    queueItemsRef.current = queueItemsRef.current.filter((item) => item.id !== id);
    setQueueItems((prev) => prev.filter((item) => item.id !== id));
    runImmediateCloudWrite((wsId) => deleteCloudQueueItem(wsId, id));
  }

  function handleBulkUpdateQueueItems(updatedItems: ContentQueueItem[]) {
    if (!guardCanEdit(false) || updatedItems.length === 0) return;
    const prevById = new Map(queueItemsRef.current.map((it) => [it.id, it]));
    const updatedMap = new Map(updatedItems.map((it) => [it.id, it]));
    const tokensById = new Map<string, number>();
    for (const [id, item] of updatedMap.entries()) {
      const prevItem = prevById.get(id);
      if (
        prevItem?.cloudScheduleMessageId &&
        prevItem.cloudScheduleMessageId !== item.cloudScheduleMessageId
      ) {
        void requestCancelCloudWebhookSchedule(prevItem.cloudScheduleMessageId).catch(
          () => undefined
        );
      }
      const pending = debouncedTimersRef.current.get(`queue:${id}`);
      if (pending) {
        window.clearTimeout(pending.timerId);
        debouncedTimersRef.current.delete(`queue:${id}`);
      }
      tokensById.set(id, registerPendingQueueUpdate(item));
    }
    queueItemsRef.current = queueItemsRef.current.map((item) => updatedMap.get(item.id) ?? item);
    setQueueItems((prev) => prev.map((item) => updatedMap.get(item.id) ?? item));
    if (cloudUser && cloudIdentity.isVerified && effectiveWorkspaceId) {
      const targetWs = effectiveWorkspaceId;
      void upsertCloudQueueItems(targetWs, updatedItems)
        .then(() => {
          for (const [id, token] of tokensById.entries()) {
            clearPendingQueueUpdate(id, token);
          }
          setCloudStatus('synced');
          setCloudError(null);
        })
        .catch((err) => {
          for (const [id, token] of tokensById.entries()) {
            clearPendingQueueUpdate(id, token);
          }
          const msg = formatCloudErrorMessage(err);
          console.error('Cloud sync bulk queue update error:', err);
          setCloudStatus('error');
          setCloudError(msg);
          notify(`Gagal menyimpan perubahan massal ke Cloud: ${msg}`);
        });
    }
  }

  function handleBulkDeleteQueueItems(ids: string[]) {
    if (!guardCanEdit(false) || ids.length === 0) return;
    const idSet = new Set(ids);
    queueItems.forEach((item) => {
      if (idSet.has(item.id) && item.cloudScheduleMessageId) {
        void requestCancelCloudWebhookSchedule(item.cloudScheduleMessageId).catch(() => undefined);
      }
    });
    for (const id of idSet) {
      const pending = debouncedTimersRef.current.get(`queue:${id}`);
      if (pending) {
        window.clearTimeout(pending.timerId);
        debouncedTimersRef.current.delete(`queue:${id}`);
      }
      pendingQueueUpdatesRef.current.delete(id);
    }
    queueItemsRef.current = queueItemsRef.current.filter((item) => !idSet.has(item.id));
    setQueueItems((prev) => prev.filter((item) => !idSet.has(item.id)));
    runImmediateCloudWrite((wsId) => deleteCloudQueueItems(wsId, ids));
  }

  function handleSubmitQueueItemReview(
    itemId: string,
    review: {
      approvalState: ApprovalState;
      reviewNotes: string;
      alsoPromoteStatus?: boolean;
    }
  ) {
    const now = new Date().toISOString();
    if (isSubscriptionLocked) {
      openUpgradeModal(subscriptionAccess.lockDescription);
      notify(subscriptionAccess.lockTitle);
      return;
    }
    const reviewer =
      cloudIdentity.displayName || cloudIdentity.email || 'Reviewer';
    const existing = queueItems.find((it) => it.id === itemId);
    if (!existing) return;

    const canPromote =
      Boolean(review.alsoPromoteStatus) &&
      activeWorkspaceRole !== 'viewer' &&
      review.approvalState === 'approved' &&
      (existing.status === 'Draft' || existing.status === 'In Production');

    const nextItem: ContentQueueItem = {
      ...existing,
      approvalState: review.approvalState,
      reviewNotes: review.reviewNotes.trim() || undefined,
      reviewedBy: reviewer,
      reviewedAt: now,
      status: canPromote ? 'Approved' : existing.status,
      updatedAt: now,
    };

    setQueueItems((prev) => prev.map((it) => (it.id === itemId ? nextItem : it)));

    if (!cloudUser || !cloudIdentity.isVerified || !effectiveWorkspaceId) return;
    const targetWs = effectiveWorkspaceId;
    setCloudStatus('syncing');
    setCloudError(null);

    const writePromise = canPromote
      ? upsertCloudQueueItem(targetWs, nextItem)
      : submitCloudQueueItemReview(targetWs, itemId, {
          approvalState: review.approvalState,
          reviewNotes: review.reviewNotes,
          reviewedBy: reviewer,
          reviewedAt: now,
        });

    void writePromise
      .then(() => setCloudStatus('synced'))
      .catch((err) => {
        console.error('Review cloud write error:', err);
        const friendly = formatCloudErrorMessage(err);
        setCloudStatus('error');
        setCloudError(friendly);
        notify(friendly);
      });
  }

  function handleSaveCalendar(brandId: string, calendar: ContentCalendarOutput) {
    if (!guardCanEdit(false)) return;
    setCalendarsByBrand((prev) => ({ ...prev, [brandId]: calendar }));
    runImmediateCloudWrite((wsId) => upsertCloudCalendar(wsId, brandId, calendar));
  }

  function handleSavePerformanceReport(report: PerformanceReportRecord) {
    if (!guardCanEdit(false)) return;
    setPerformanceReports((prev) => {
      const exists = prev.some((r) => r.id === report.id);
      if (exists) {
        return prev.map((r) => (r.id === report.id ? report : r));
      }
      return [report, ...prev].slice(0, 60);
    });
    runImmediateCloudWrite((wsId) => upsertCloudPerformanceReport(wsId, report));
  }

  function handleDeletePerformanceReport(reportId: string) {
    if (!guardCanEdit(false)) return;
    setPerformanceReports((prev) => prev.filter((r) => r.id !== reportId));
    runImmediateCloudWrite((wsId) => deleteCloudPerformanceReport(wsId, reportId));
  }

  function handleChangeWebhookProfiles(
    updater: (prev: WebhookProfilesStore) => WebhookProfilesStore
  ) {
    if (!guardCanEdit(true)) return;
    setWebhookProfiles((prev) => {
      const next = updater(prev);
      if (cloudUser && cloudIdentity.isVerified && isOwnWorkspace) {
        const uid = cloudUser.uid;
        setWebhookSyncStatus('saving');
        setWebhookSyncError(null);
        scheduleDebouncedCloudWrite(
          'meta:webhooks',
          async () => {
            try {
              await saveCloudWebhookProfiles(
                uid,
                next,
                latestBundleRef.current.activeBrandId
              );
              setWebhookSyncStatus('saved');
              setWebhookSyncError(null);
              setWebhookLastSyncedAt(new Date().toISOString());
            } catch (err) {
              const msg = formatCloudErrorMessage(err);
              setWebhookSyncStatus('error');
              setWebhookSyncError(msg);
              throw err;
            }
          },
          600
        );
      }
      return next;
    });
  }

  async function handleSaveWebhookProfilesNow(): Promise<void> {
    if (!guardCanEdit(true)) return;
    if (!cloudUser || !cloudIdentity.isVerified || !isOwnWorkspace) {
      notify('Masuk dengan akun Google pemilik workspace untuk menyimpan Webhook ke Cloud.');
      return;
    }
    const pending = debouncedTimersRef.current.get('meta:webhooks');
    if (pending) {
      window.clearTimeout(pending.timerId);
      debouncedTimersRef.current.delete('meta:webhooks');
    }
    setWebhookSyncStatus('saving');
    setWebhookSyncError(null);
    try {
      const saved = await saveCloudWebhookProfiles(
        cloudUser.uid,
        latestBundleRef.current.webhookProfiles,
        latestBundleRef.current.activeBrandId
      );
      setWebhookProfiles(saved);
      setWebhookSyncStatus('saved');
      setWebhookSyncError(null);
      setWebhookLastSyncedAt(new Date().toISOString());
      notify('URL Webhook berhasil disimpan permanen ke Cloud!');
    } catch (err) {
      const msg = formatCloudErrorMessage(err);
      setWebhookSyncStatus('error');
      setWebhookSyncError(msg);
      notify(`Gagal menyimpan URL Webhook ke Cloud: ${msg}`);
    }
  }

  async function handleReloadWebhookProfilesFromCloud(): Promise<void> {
    if (!cloudUser || !cloudIdentity.isVerified || !effectiveWorkspaceId) {
      notify('Masuk dengan akun Google untuk memuat pengaturan Webhook dari Cloud.');
      return;
    }
    setWebhookSyncStatus('saving');
    setWebhookSyncError(null);
    try {
      const res = await fetchCloudWebhookProfiles(effectiveWorkspaceId);
      setWebhookProfiles(res.webhookProfiles);
      if (res.webhookLogs.length > 0) {
        setWebhookLogs(res.webhookLogs);
      }
      const hasAnyUrl =
        Boolean(res.webhookProfiles.shared?.url?.trim()) ||
        Object.values(res.webhookProfiles.byBrand || {}).some((ov) => Boolean(ov?.url?.trim()));
      setWebhookSyncStatus(hasAnyUrl ? 'saved' : 'idle');
      setWebhookLastSyncedAt(hasAnyUrl ? new Date().toISOString() : null);
      notify(
        hasAnyUrl
          ? 'Pengaturan URL Webhook berhasil dimuat ulang dari Cloud!'
          : 'Di Cloud belum ada URL Webhook tersimpan. Tempel URL Make.com Anda lalu klik "Simpan ke Cloud".'
      );
    } catch (err) {
      const msg = formatCloudErrorMessage(err);
      setWebhookSyncStatus('error');
      setWebhookSyncError(msg);
      notify(`Gagal memuat Webhook dari Cloud: ${msg}`);
    }
  }

  function handleAppendWebhookLog(entry: WebhookDispatchLog) {
    if (!guardCanEdit(true)) return;
    setWebhookLogs((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      if (isOwnWorkspace) {
        runImmediateCloudWrite((uid) => saveCloudWebhookLogs(uid, next));
      }
      return next;
    });
  }

  const autoPublishScheduler = useAutoPublishScheduler({
    items: queueItems,
    brands,
    webhookProfiles,
    authTokensByScope,
    cloudWorkspaceId:
      cloudUser && cloudIdentity.isVerified && isOwnWorkspace && !isPureTeamAssistant
        ? cloudUser.uid
        : null,
    enabled:
      !cloudUser ||
      (isOwnWorkspace &&
        !isPureTeamAssistant &&
        !isSubscriptionLocked &&
        subscriptionAccess.allowsAutoWebhook),
    onUpdateItem: handleUpdateQueueItem,
    onUpdateItemImmediate: handleUpdateQueueItemImmediate,
    onAppendWebhookLog: handleAppendWebhookLog,
    onNotify: notify,
  });

  async function handleSaveStudioWorkspaceName(nextName: string) {
    if (!cloudUser || !cloudIdentity.isVerified || isPureTeamAssistant) return;
    if (isSubscriptionLocked) {
      openUpgradeModal(subscriptionAccess.lockDescription);
      throw new Error(subscriptionAccess.lockTitle);
    }
    await saveWorkspaceDisplayName(cloudUser.uid, nextName);
    setOwnWorkspaceName(nextName);
    notify(`Nama Workspace diperbarui menjadi "${nextName}".`);
  }

  async function handleInviteTeamMember(params: {
    memberEmail: string;
    memberName: string;
    role: TeamRole;
    brandAccessScope?: BrandAccessScope;
    allowedBrandIds?: string[];
    strictEmailMatch?: boolean;
  }) {
    if (!cloudUser || !cloudIdentity.isVerified || !cloudIdentity.email || isPureTeamAssistant) return;
    if (isSubscriptionLocked) {
      openUpgradeModal(subscriptionAccess.lockDescription);
      throw new Error(subscriptionAccess.lockTitle);
    }
    const activeOrPendingCount = ownedMembers.filter(
      (m) => m.status === 'active' || m.status === 'pending'
    ).length;
    if (!isSuperAdmin && activeOrPendingCount >= subscriptionAccess.maxTeamMembers) {
      const limitMsg =
        subscriptionAccess.maxTeamMembers === 0
          ? 'Paket Trial Gratis belum mencakup kursi anggota tim. Upgrade ke Starter (1 tim), Pro (3 tim), atau Agensi (10 tim).'
          : `Batas anggota tim paket ${subscriptionAccess.planLabel} (${subscriptionAccess.maxTeamMembers} orang) telah tercapai. Upgrade paket untuk menambah kursi tim.`;
      openUpgradeModal(limitMsg);
      throw new Error(limitMsg);
    }
    const created = await inviteTeamMember({
      ownerUid: cloudUser.uid,
      ownerEmail: cloudIdentity.email,
      ownerName: cloudIdentity.displayName || cloudIdentity.email,
      workspaceName: ownWorkspaceName,
      memberEmail: params.memberEmail,
      memberName: params.memberName,
      role: params.role,
      brandAccessScope: params.brandAccessScope ?? 'all',
      allowedBrandIds: params.allowedBrandIds ?? [],
      strictEmailMatch: params.strictEmailMatch === true,
      existingMembers: ownedMembers,
    });
    const scopeSummary =
      created.brandAccessScope === 'selected'
        ? ` (${created.allowedBrandIds.length} Brand dipilih)`
        : ' (Semua Brand)';
    notify(
      `Undangan dibuat untuk ${params.memberEmail.toLowerCase()}${scopeSummary}! Klik "Salin Link" atau "Pesan WA" di daftar anggota.`
    );
    return created;
  }

  async function handleResendTeamInvite(
    membership: WorkspaceMembership
  ): Promise<WorkspaceMembership | null> {
    if (!cloudUser || !cloudIdentity.isVerified || !cloudIdentity.email || isPureTeamAssistant) return null;
    if (isSubscriptionLocked) {
      openUpgradeModal(subscriptionAccess.lockDescription);
      throw new Error(subscriptionAccess.lockTitle);
    }
    await revokeTeamMemberAccess(cloudUser.uid, membership);
    const fresh = await inviteTeamMember({
      ownerUid: cloudUser.uid,
      ownerEmail: cloudIdentity.email,
      ownerName: cloudIdentity.displayName || cloudIdentity.email,
      workspaceName: ownWorkspaceName,
      memberEmail: membership.memberEmail,
      memberName: membership.memberName,
      role: membership.role,
      brandAccessScope: membership.brandAccessScope ?? 'all',
      allowedBrandIds: membership.allowedBrandIds ?? [],
      // Re-issued link uses flexible 1-click token so assistants are never blocked by secondary Gmail/JWT quirks
      strictEmailMatch: false,
      existingMembers: ownedMembers.filter((m) => m.id !== membership.id),
    });
    notify(
      `Link undangan baru (aktif 30 hari) berhasil dibuat untuk ${membership.memberEmail}!`
    );
    return fresh;
  }

  async function handleUpdateTeamMemberRole(membership: WorkspaceMembership, newRole: TeamRole) {
    if (!cloudUser || !cloudIdentity.isVerified || isPureTeamAssistant) return;
    await updateTeamMemberRole(cloudUser.uid, membership, newRole);
    notify(
      `Peran ${membership.memberName || membership.memberEmail} diperbarui menjadi ${
        newRole === 'editor' ? 'Asisten / Editor' : 'Viewer (Baca Saja)'
      }.`
    );
  }

  async function handleUpdateTeamMemberBrandAccess(
    membership: WorkspaceMembership,
    brandAccessScope: BrandAccessScope,
    allowedBrandIds: string[]
  ) {
    if (!cloudUser || !cloudIdentity.isVerified || isPureTeamAssistant) return;
    await updateTeamMemberBrandAccess(
      cloudUser.uid,
      membership,
      brandAccessScope,
      allowedBrandIds
    );
    notify(
      brandAccessScope === 'selected'
        ? `Akses brand ${membership.memberName || membership.memberEmail} diperbarui (${allowedBrandIds.length} Brand dipilih). Perubahan langsung berlaku.`
        : `Akses brand ${membership.memberName || membership.memberEmail} diubah menjadi Semua Brand.`
    );
  }

  async function handleRevokeTeamMember(membership: WorkspaceMembership) {
    if (!cloudUser || !cloudIdentity.isVerified || isPureTeamAssistant) return;
    await revokeTeamMemberAccess(cloudUser.uid, membership);
    notify(`Akses ${membership.memberEmail} langsung dicabut dari workspace Anda.`);
  }

  async function handleAcceptWorkspaceInvite(membership: WorkspaceMembership) {
    if (!cloudUser || !cloudIdentity.isVerified || !cloudIdentity.email) return;
    await acceptWorkspaceInvite(membership, {
      uid: cloudUser.uid,
      email: cloudIdentity.email,
      displayName: cloudIdentity.displayName,
    });
    setUrlPendingInvite(null);
    setInviteResolveError(null);
    setPendingInviteTokenId(null);
    try {
      window.sessionStorage.removeItem('marketeam_pending_invite_id');
      window.localStorage.removeItem('marketeam_pending_invite_backup_v1');
      if (window.location.search.includes('invite=')) {
        const cleanUrl = `${window.location.pathname}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {
      // ignore
    }
    setIncomingMemberships((prev) => {
      const activated: WorkspaceMembership = {
        ...membership,
        memberUid: cloudUser.uid,
        memberName: cloudIdentity.displayName || membership.memberName,
        status: 'active',
        updatedAt: new Date().toISOString(),
      };
      const exists = prev.some((m) => m.id === activated.id);
      return exists
        ? prev.map((m) => (m.id === activated.id ? activated : m))
        : [activated, ...prev];
    });
    setExplicitOwnWorkspace(false);
    setActiveWorkspaceId(membership.workspaceId);
    try {
      window.localStorage.removeItem(`marketeam_explicit_own_ws_v1_${cloudUser.uid}`);
      window.localStorage.setItem(
        `marketeam_active_workspace_v1_${cloudUser.uid}`,
        membership.workspaceId
      );
    } catch {
      // ignore
    }
    setTeamModalOpen(false);
    notify(`Berhasil bergabung! Anda kini berada di Workspace "${membership.workspaceName}".`);
  }

  async function handleJoinByInviteInput(rawInput: string) {
    if (!cloudUser || !cloudIdentity.isVerified || !cloudIdentity.email) {
      throw new Error('Silakan masuk dengan akun Google terlebih dahulu.');
    }
    const trimmed = rawInput.trim();

    // Support direct ?workspace=<ownerId> links pasted into the join box
    const wsMatch = trimmed.match(/[?&]workspace=([a-zA-Z0-9_-]{8,128})/);
    if (wsMatch) {
      const targetWsId = wsMatch[1];
      const activeMatch = mergedIncomingMemberships.find(
        (m) => m.workspaceId === targetWsId && m.status === 'active'
      );
      if (activeMatch) {
        setExplicitOwnWorkspace(false);
        setActiveWorkspaceId(activeMatch.workspaceId);
        try {
          window.localStorage.removeItem(`marketeam_explicit_own_ws_v1_${cloudUser.uid}`);
          window.localStorage.setItem(
            `marketeam_active_workspace_v1_${cloudUser.uid}`,
            activeMatch.workspaceId
          );
        } catch {
          // ignore
        }
        setInviteResolveError(null);
        setTeamModalOpen(false);
        notify(`Terhubung langsung ke Workspace "${activeMatch.workspaceName}"!`);
        return;
      }
      const pendingMatch = mergedIncomingMemberships.find(
        (m) => m.workspaceId === targetWsId && m.status === 'pending' && !isInviteExpired(m)
      );
      if (pendingMatch) {
        await handleAcceptWorkspaceInvite(pendingMatch);
        return;
      }
      throw new Error(
        `Akun ${cloudIdentity.email} belum terdaftar aktif di workspace pada link tersebut. Minta pemilik mengirim link undangan (inv_...) terbaru atau pastikan login memakai email yang diundang.`
      );
    }

    let extractedId = trimmed;
    const match = trimmed.match(/inv_[a-zA-Z0-9]{20,64}/);
    if (match) {
      extractedId = match[0];
    }
    if (!isValidInviteTokenId(extractedId)) {
      throw new Error(
        'Format link/kode undangan tidak valid. Minta pemilik klik "Salin Link" di Mode Tim lalu tempel link (?invite=inv_...) di sini.'
      );
    }

    const lookup = await lookupWorkspaceInviteById(extractedId, cloudUser.uid);

    if (lookup.status === 'already_active_self') {
      setExplicitOwnWorkspace(false);
      setActiveWorkspaceId(lookup.invite.workspaceId);
      try {
        window.localStorage.removeItem(`marketeam_explicit_own_ws_v1_${cloudUser.uid}`);
        window.localStorage.setItem(
          `marketeam_active_workspace_v1_${cloudUser.uid}`,
          lookup.invite.workspaceId
        );
      } catch {
        // ignore
      }
      setInviteResolveError(null);
      setTeamModalOpen(false);
      notify(`Anda sudah tergabung! Membuka Workspace "${lookup.invite.workspaceName}".`);
      return;
    }

    if (lookup.status === 'permission_denied') {
      throw new Error(
        `Akses undangan ditolak untuk akun ${cloudIdentity.email}. Link ini kemungkinan dikunci khusus untuk email Google lain yang didaftarkan pemilik, atau sesi Google Anda perlu disegarkan. Klik "Ganti Akun Google" di bawah atau minta pemilik klik "Link Baru".`
      );
    }

    if (lookup.status === 'expired') {
      throw new Error(
        'Link undangan ini sudah kedaluwarsa (melebihi 30 hari). Minta pemilik klik "Link Baru" di Mode Tim.'
      );
    }

    if (lookup.status === 'already_active_other') {
      throw new Error(
        'Link undangan ini sudah pernah dipakai oleh akun Google lain. Minta pemilik klik "Link Baru" atau "+ Undang Anggota" di Mode Tim.'
      );
    }

    if (lookup.status === 'revoked') {
      throw new Error('Undangan ini sudah dicabut oleh pemilik workspace.');
    }

    if (lookup.status !== 'pending') {
      const existingPending = mergedIncomingMemberships.find(
        (m) => m.status === 'pending' && !isInviteExpired(m)
      );
      if (existingPending) {
        await handleAcceptWorkspaceInvite(existingPending);
        return;
      }
      throw new Error(
        'Link undangan lama ini sudah tidak berlaku (kemungkinan pemilik sudah menekan "Link Baru" / "Undang Ulang" atau mencabutnya). Minta pemilik menyalin link terbaru dari tombol "Salin Link".'
      );
    }

    if (lookup.invite.ownerId === cloudUser.uid) {
      throw new Error('Link undangan ini milik Workspace Anda sendiri.');
    }

    await handleAcceptWorkspaceInvite(lookup.invite);
  }

  async function handleLeaveSharedWorkspace(membership: WorkspaceMembership) {
    if (!cloudUser || !cloudIdentity.isVerified) return;
    await leaveSharedWorkspace(membership, cloudUser.uid);
    if (activeWorkspaceId === membership.workspaceId) {
      setActiveWorkspaceId(cloudUser.uid);
      try {
        window.localStorage.setItem(`marketeam_active_workspace_v1_${cloudUser.uid}`, cloudUser.uid);
      } catch {
        // ignore
      }
    }
    notify(`Anda keluar dari Workspace "${membership.workspaceName}".`);
  }

  function handleOpenQueueItemInSeo(item: ContentQueueItem) {
    const matchedBrand = brands.find(
      (b) => b.brandName.toLowerCase() === item.brandName.toLowerCase()
    );
    if (matchedBrand && matchedBrand.id !== activeBrandId) {
      handleSelectBrand(matchedBrand.id, false);
    }
    setPendingSeoQueueItemId(item.id);
    setActiveTab('seo');
    notify(`Bahan "${item.title}" dimuat ke SEO & Script Studio.`);
  }

  function handleOpenPosterInVisualStudio(item: ContentQueueItem) {
    handleAddQueueItems([item]);
    setPendingQueueVisualItemId(item.id);
    setActiveTab('queue');
    notify(
      `Draft Poster 4:5 "${item.title}" siap di Content Queue & Visual Studio. Sesuaikan foto produk atau klik Unduh!`
    );
  }

  function handleExportWorkspaceBackup() {
    const snapshot = buildWorkspaceBackupSnapshot({
      brands,
      activeBrandId,
      campaigns,
      queue: queueItems,
      performanceReports,
    });
    const stamp = new Date().toISOString().slice(0, 10);
    exportJsonFile(snapshot, `marketeam-ai-backup-${stamp}.json`);
    notify(
      `Backup lengkap diunduh (${snapshot.brands.length} Brand, ${snapshot.queue.length} Queue, ${snapshot.campaigns.length} Kampanye).`
    );
  }

  function handleRestoreWorkspaceBackup(snapshot: WorkspaceBackupSnapshot) {
    if (!guardCanEdit(true)) return;
    restoreWorkspaceBackupSnapshot(snapshot);
    setBrands(snapshot.brands);
    setActiveBrandId(snapshot.activeBrandId);
    pendingCloudActiveBrandRef.current = snapshot.activeBrandId;
    setCampaigns(snapshot.campaigns);
    setActiveCampaignId(snapshot.campaigns[0]?.id ?? null);
    setQueueItems(snapshot.queue);
    setCalendarsByBrand(snapshot.calendarsByBrand);
    if (Array.isArray(snapshot.performanceReports)) {
      setPerformanceReports(snapshot.performanceReports);
    }
    setWebhookProfiles(snapshot.webhookProfiles);

    if (cloudUser && cloudIdentity.isVerified) {
      const uid = cloudUser.uid;
      void (async () => {
        try {
          setCloudStatus('syncing');
          await uploadBundleItemsToCloud(uid, {
            brands: snapshot.brands,
            activeBrandId: snapshot.activeBrandId,
            campaigns: snapshot.campaigns,
            queue: snapshot.queue,
            calendarsByBrand: snapshot.calendarsByBrand,
            performanceReports: snapshot.performanceReports ?? [],
            webhookProfiles: snapshot.webhookProfiles,
            webhookLogs: latestBundleRef.current.webhookLogs,
          });
          await saveCloudWorkspaceMeta(uid, {
            activeBrandId: snapshot.activeBrandId,
            webhookProfiles: snapshot.webhookProfiles,
            webhookLogs: latestBundleRef.current.webhookLogs,
          });
          setCloudStatus('synced');
          notify(
            `Workspace dipulihkan & disinkronkan ke Cloud (${snapshot.brands.length} Brand, ${snapshot.queue.length} Queue).`
          );
        } catch (err) {
          console.error('Restore cloud sync error:', err);
          setCloudStatus('error');
          setCloudError(formatCloudErrorMessage(err));
        }
      })();
      return;
    }

    notify(
      `Workspace dipulihkan: ${snapshot.brands.length} Brand, ${snapshot.queue.length} Queue, dan ${Object.keys(snapshot.calendarsByBrand).length} Kalender 30 Hari aktif!`
    );
  }

  if (handoffTarget) {
    return (
      <Suspense fallback={<WorkspaceTabFallback />}>
        <MobileHandoffView
          target={handoffTarget}
          isSignedIn={Boolean(cloudUser)}
          isVerified={cloudIdentity.isVerified}
          userEmail={cloudIdentity.email}
          isAuthBusy={isCloudBusy}
          onSignIn={() => void handleCloudSignIn()}
          onSignInRedirect={() => void handleCloudSignInRedirect()}
          onExitHandoff={() => {
            setHandoffTarget(null);
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('handoffWorkspace');
              url.searchParams.delete('handoffItem');
              window.history.replaceState({}, '', url.pathname + url.search + url.hash);
            } catch {
              // ignore history errors
            }
          }}
        />
      </Suspense>
    );
  }

  if (remoteRouteActive) {
    return (
      <Suspense fallback={<WorkspaceTabFallback />}>
        <TeleprompterRemoteView
          initialTarget={remoteTarget}
          isSignedIn={Boolean(cloudUser)}
          isVerified={cloudIdentity.isVerified}
          userEmail={cloudIdentity.email}
          defaultWorkspaceId={effectiveWorkspaceId || cloudUser?.uid || null}
          isAuthBusy={isCloudBusy}
          onSignIn={() => void handleCloudSignIn()}
          onSignInRedirect={() => void handleCloudSignInRedirect()}
          onExitRemote={() => {
            setRemoteRouteActive(false);
            setRemoteTarget(null);
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('remoteWorkspace');
              url.searchParams.delete('remoteSession');
              url.searchParams.delete('remote');
              window.history.replaceState({}, '', url.pathname + url.search + url.hash);
            } catch {
              // ignore history errors
            }
          }}
        />
      </Suspense>
    );
  }

  if (!authResolved) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#FAF6F0] text-[#162A47] px-6">
        <p className="font-display text-lg font-extrabold tracking-[0.06em] uppercase text-[#162A47]">
          MARKETEAM
        </p>
        <div className="mt-4 flex items-center gap-2 text-xs text-[#64748B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#E87D1E]" />
          <span>Memeriksa sesi akun...</span>
        </div>
      </div>
    );
  }

  if (!cloudUser) {
    const firstPendingInvite = pendingInvites[0] ?? null;
    return (
      <>
        <WelcomeGateView
          billingConfig={billingConfig}
          isBusy={isCloudBusy}
          errorMessage={cloudError}
          popupHelpNeeded={popupHelpNeeded}
          unauthorizedDomainHost={cloudDomainIssue?.hostname ?? null}
          hasPendingInvite={Boolean(firstPendingInvite)}
          inviteWorkspaceName={firstPendingInvite?.workspaceName ?? null}
          onSignIn={() => void handleCloudSignIn()}
          onSignInRedirect={() => void handleCloudSignInRedirect()}
          onOpenPricing={() => openUpgradeModal()}
        />
        <Suspense fallback={null}>
          {upgradeModalOpen && (
            <SubscriptionUpgradeModal
              isOpen={upgradeModalOpen}
              onClose={() => setUpgradeModalOpen(false)}
              access={subscriptionAccess}
              billingConfig={billingConfig}
              userEmail=""
              reasonMessage={upgradeModalReason}
              onSignInGoogle={() => {
                setUpgradeModalOpen(false);
                void handleCloudSignIn();
              }}
            />
          )}
        </Suspense>
      </>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6F0] text-[#162A47]">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        brands={visibleBrands}
        activeBrand={activeBrand}
        onSelectBrand={(id) => handleSelectBrand(id, true)}
        queueCount={visibleQueueItems.length}
        activeAlgorithmRulesCount={activeAlgorithmRuleStrings.length}
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenRemoteScanner={() => setRemoteScannerOpen(true)}
        onQuickInstallKaidahKerja={
          isSuperAdmin &&
          isOwnWorkspace &&
          !visibleBrands.some((b) => isKaidahKerjaBrand(b))
            ? () => {
                handleInstallKaidahKerjaStarterKit(false, 'primary');
                setActiveTab('brand');
              }
            : undefined
        }
        onNotify={notify}
        cloudSync={{
          status: cloudStatus,
          userEmail: cloudIdentity.email,
          userName: cloudIdentity.displayName,
          errorMessage: cloudError,
          unauthorizedDomainHost: cloudDomainIssue?.hostname ?? null,
          unauthorizedDomainUrl: cloudDomainIssue?.consoleUrl ?? null,
          syncCounts: {
            brands: visibleBrands.length,
            campaigns: visibleCampaigns.length,
            queue: visibleQueueItems.length,
          },
          popupHelpNeeded,
          isBusy: isCloudBusy,
          onSignIn: () => void handleCloudSignIn(),
          onSignInRedirect: () => void handleCloudSignInRedirect(),
          onExportBackup: handleExportWorkspaceBackup,
          onSignOut: () => void handleCloudSignOut(),
          onForceSync: () => void handleForceSyncLocalToCloud(),
          onRunVerification: effectiveWorkspaceId
            ? async (): Promise<CloudSyncVerificationReport> => {
                const report = await runCloudSyncSelfVerification(effectiveWorkspaceId);
                if (report.ok) {
                  setCloudStatus('synced');
                  setCloudError(null);
                  notify(report.summary);
                }
                return report;
              }
            : undefined,
          onOpenTeamModal: () => setTeamModalOpen(true),
          teamPendingInvites: pendingInvites.length,
          teamMembersCount: ownedMembers.length,
          sharedWorkspaceLabel: activeSharedMembership?.workspaceName ?? null,
          sharedWorkspaceRole: effectiveWorkspaceRole,
        }}
        saas={{
          isSuperAdmin,
          isSignedIn: Boolean(cloudUser && cloudIdentity.isVerified),
          isSharedWorkspace: !isOwnWorkspace,
          isPureTeamAssistant,
          isAssistantOutsideWorkspace: isAssistantOutsideAssignedWorkspace,
          sharedWorkspaceUnlimited: !isOwnWorkspace && workspaceIsSuperAdminOwned,
          sharedWorkspaceOwnerName: activeSharedMembership?.ownerName,
          access: subscriptionAccess,
          onOpenUpgrade: openUpgradeModal,
        }}
      />

      {/* SaaS Subscription Read-Only Lockout & Low-Credit / Expiring Reminder Banner */}
      {cloudUser &&
        !isEffectiveUnlimited &&
        (isSubscriptionLocked ||
          (isOwnWorkspace && (subscriptionAccess.isLowCredit || subscriptionAccess.isExpiringSoon))) && (
        <div className="pwa-safe-x w-full max-w-[1600px] mx-auto pt-3">
          {isSubscriptionLocked ? (
            <div className="px-4 py-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Lock className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#991B1B]">
                    {!isOwnWorkspace
                      ? `Paket Pemilik Workspace (${activeSharedMembership?.workspaceName || 'Tim'}) Sedang Terkunci`
                      : subscriptionAccess.lockTitle}
                  </div>
                  <p className="text-xs text-[#7F1D1D] mt-0.5 leading-relaxed">
                    {!isOwnWorkspace
                      ? `Akses tim mengikuti paket milik ${activeSharedMembership?.ownerName || 'Pemilik Workspace'}. Hubungi pemilik workspace untuk memperpanjang atau menambah kuota kredit AI.`
                      : subscriptionAccess.lockDescription}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportWorkspaceBackup}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor Backup JSON</span>
                </button>
                {isOwnWorkspace && (
                  <button
                    type="button"
                    onClick={() => openUpgradeModal(subscriptionAccess.lockDescription)}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
                  >
                    <span>Upgrade / Perpanjang Paket</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="px-4 py-2.5 bg-[#FFF7ED] border border-[#F59E3F]/50 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A3412]">
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#E87D1E] shrink-0" />
                <span>
                  <strong>Paket {subscriptionAccess.planLabel}:</strong>{' '}
                  {subscriptionAccess.isLowCredit && (
                    <>
                      sisa{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {subscriptionAccess.remainingCredits}/{subscriptionAccess.monthlyCreditLimit}
                      </span>{' '}
                      kredit AI
                    </>
                  )}
                  {subscriptionAccess.isLowCredit && subscriptionAccess.isExpiringSoon && ' · '}
                  {subscriptionAccess.isExpiringSoon && (
                    <>
                      berakhir dalam{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {subscriptionAccess.daysRemaining}
                      </span>{' '}
                      hari
                    </>
                  )}
                  . Upgrade lebih awal agar produksi konten tidak terhenti.
                </span>
              </span>
              <button
                type="button"
                onClick={() => openUpgradeModal()}
                className="h-7 px-3 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
              >
                Lihat Paket Upgrade
              </button>
            </div>
          )}
        </div>
      )}

      {/* Live Shared Workspace Context & Pending Invite Banners */}
      {cloudUser && (activeSharedMembership || pendingInvites.length > 0) && (
        <div className="pwa-safe-x w-full max-w-[1600px] mx-auto pt-3 space-y-2">
          {pendingInvites.length > 0 && !isAssistantOutsideAssignedWorkspace && (
            <div className="px-4 py-2.5 bg-[#FFF7ED] border border-[#E87D1E]/45 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A3412]">
              <span>
                <strong>Undangan Workspace Masuk:</strong> Anda diundang ke{' '}
                <strong>{pendingInvites[0].workspaceName}</strong> oleh{' '}
                {pendingInvites[0].ownerName} sebagai{' '}
                <strong>
                  {pendingInvites[0].role === 'editor' ? 'Asisten / Editor' : 'Viewer'}
                </strong>
                .
              </span>
              <button
                type="button"
                onClick={() => setTeamModalOpen(true)}
                className="h-7 px-3 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
              >
                Lihat &amp; Terima Undangan
              </button>
            </div>
          )}

          {activeSharedMembership && (
            <div className="px-4 py-2.5 bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-[#1E3A8A]">
              <span>
                Anda sedang bekerja di <strong>{activeSharedMembership.workspaceName}</strong>{' '}
                (milik {activeSharedMembership.ownerName}) · Peran:{' '}
                <strong>
                  {activeWorkspaceRole === 'editor'
                    ? 'Asisten / Editor (khusus di workspace ini)'
                    : 'Viewer / Klien (Mode Baca + Review & Persetujuan Konten)'}
                </strong>
                {isBrandRestrictedAssistant && (
                  <>
                    {' · '}
                    <span>
                      Fokus Brand:{' '}
                      <strong>
                        {visibleBrands.length} Brand ditugaskan
                      </strong>
                    </span>
                  </>
                )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTeamModalOpen(true)}
                  className="h-7 px-2.5 text-xs font-semibold text-[#1E3A8A] bg-white hover:bg-[#E0E7FF] border border-[#C7D2FE] rounded-lg"
                >
                  {isPureTeamAssistant ? 'Info Workspace Tim' : 'Pindah Workspace'}
                </button>
                {!isPureTeamAssistant && (
                  <button
                    type="button"
                    onClick={() => {
                      setExplicitOwnWorkspace(true);
                      setActiveWorkspaceId(cloudUser.uid);
                      try {
                        window.localStorage.setItem(
                          `marketeam_explicit_own_ws_v1_${cloudUser.uid}`,
                          '1'
                        );
                        window.localStorage.setItem(
                          `marketeam_active_workspace_v1_${cloudUser.uid}`,
                          cloudUser.uid
                        );
                      } catch {
                        // ignore
                      }
                    }}
                    className="h-7 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg"
                  >
                    Kembali ke Workspace Saya
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <main className="flex-1 w-full max-w-[1600px] mx-auto pwa-safe-x py-5 sm:py-6 pwa-safe-bottom">
        {isAssistantOutsideAssignedWorkspace ? (
          <section className="max-w-2xl mx-auto mt-6 bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.06)]">
            <div className="bg-[#162A47] px-6 py-5 text-white">
              <div className="text-xs font-mono text-[#5EEAD4]">
                Mode Asisten Terbatas · Khusus Workspace Tim
              </div>
              <h1 className="text-lg sm:text-xl font-bold mt-1">
                Masuk ke Workspace Tim untuk Mulai Bekerja
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                Akun <strong>{cloudIdentity.email}</strong> terdaftar sebagai Anggota Tim / Asisten.
                Semua fitur produksi konten &amp; agen AI hanya diizinkan berjalan di dalam Workspace
                Tim yang disediakan pemilik.
              </p>
            </div>

            <div className="p-6 space-y-4">
              {pendingInvites.length > 0 ? (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-[#162A47]">
                    Undangan Workspace Menunggu Konfirmasi ({pendingInvites.length})
                  </div>
                  {pendingInvites.map((inv) => {
                    const expired = isInviteExpired(inv);
                    return (
                      <div
                        key={inv.id}
                        className="p-4 bg-[#FFF7ED] border border-[#E87D1E]/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#162A47]">
                            {inv.workspaceName}
                          </div>
                          <div className="text-xs text-[#475569] mt-0.5">
                            Pemilik: <strong>{inv.ownerName}</strong> · Peran:{' '}
                            <strong className="text-[#1A7A62]">
                              {inv.role === 'editor' ? 'Asisten / Editor' : 'Viewer (Baca Saja)'}
                            </strong>
                          </div>
                          {expired && (
                            <div className="text-xs font-semibold text-[#DC2626] mt-1">
                              Link undangan ini sudah kedaluwarsa. Minta pemilik membuat link baru.
                            </div>
                          )}
                        </div>
                        {!expired && (
                          <button
                            type="button"
                            onClick={() => void handleAcceptWorkspaceInvite(inv)}
                            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap shrink-0"
                          >
                            <span>Terima &amp; Masuk Workspace</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl text-xs text-[#475569] leading-relaxed">
                  Belum ada workspace tim aktif yang terbuka saat ini. Klik tombol di bawah untuk
                  membuka daftar undangan atau menempelkan kode undangan dari pemilik workspace.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0EAE1]">
                <button
                  type="button"
                  onClick={() => setTeamModalOpen(true)}
                  className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg"
                >
                  <span>Buka Menu Workspace Tim</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCloudSignOut()}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F0] hover:bg-[#FDE4DF] rounded-lg"
                >
                  <span>Keluar / Ganti Akun Google</span>
                </button>
              </div>
            </div>
          </section>
        ) : isAssistantWithoutAssignedBrands ? (
          <section className="max-w-xl mx-auto mt-8 bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.06)]">
            <div className="bg-[#162A47] px-6 py-5 text-white flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 text-[#5EEAD4] flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-mono text-[#5EEAD4]">
                  Akses Brand Khusus · {activeSharedMembership?.workspaceName}
                </div>
                <h1 className="text-base sm:text-lg font-bold mt-0.5">
                  Belum Ada Brand Brain yang Ditugaskan
                </h1>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                Pemilik workspace (<strong>{activeSharedMembership?.ownerName}</strong>) membatasi
                akses Anda ke Brand Brain tertentu, dan saat ini belum ada brand aktif yang dipilih
                untuk tugas Anda.
              </p>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Silakan hubungi pemilik workspace untuk mencentang Brand Brain tugas Anda di menu{' '}
                <strong>Mode Tim → Atur Brand</strong>. Begitu dipilih, semua jadwal, konten, dan
                aset brand tersebut akan langsung muncul di sini.
              </p>
              <div className="pt-2 border-t border-[#F0EAE1] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTeamModalOpen(true)}
                  className="h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg"
                >
                  Lihat Info Workspace Tim
                </button>
              </div>
            </div>
          </section>
        ) : (
          <Suspense fallback={<WorkspaceTabFallback />}>
        {activeTab === 'campaign' && (
          <CampaignStudioView
            activeBrand={activeBrand}
            campaigns={visibleCampaigns}
            queueItems={visibleQueueItems}
            performanceReports={visiblePerformanceReports}
            activeCampaignId={activeCampaignId}
            onSelectCampaign={setActiveCampaignId}
            onUpsertCampaign={handleUpsertCampaign}
            onAddQueueItems={handleAddQueueItems}
            onNotify={notify}
          />
        )}

        {activeTab === 'brand' && (
          <BrandBrainView
            brands={visibleBrands}
            activeBrand={activeBrand}
            workspaceRole={effectiveWorkspaceRole}
            workspaceCounts={{
              campaigns: visibleCampaigns.length,
              queue: visibleQueueItems.length,
            }}
            garvinoesStarterReady={
              isSuperAdmin && isOwnWorkspace
                ? {
                    hasBrand: visibleBrands.some((b) => b.id === GARVINOES_BRAND_ID),
                    missingItemCount: GARVINOES_STARTER_QUEUE_IDS.filter(
                      (id) => !visibleQueueItems.some((q) => q.id === id)
                    ).length,
                    needsResearchUpgrade: needsGarvinoesResearchUpgrade(
                      visibleBrands.find((b) => b.id === GARVINOES_BRAND_ID)
                    ),
                  }
                : undefined
            }
            onInstallGarvinoesStarterKit={
              isSuperAdmin && isOwnWorkspace ? handleInstallGarvinoesStarterKit : undefined
            }
            marketeamStarterReady={
              isSuperAdmin && isOwnWorkspace
                ? {
                    hasBrand: visibleBrands.some((b) => b.id === MARKETEAM_BRAND_ID),
                    missingCarouselCount: MARKETEAM_STARTER_QUEUE_IDS.filter(
                      (id) => !visibleQueueItems.some((q) => q.id === id)
                    ).length,
                    needsEcosystemUpgrade: needsMarketeamEcosystemUpgrade(
                      visibleBrands.find((b) => b.id === MARKETEAM_BRAND_ID)
                    ),
                  }
                : undefined
            }
            onInstallMarketeamStarterKit={
              isSuperAdmin && isOwnWorkspace ? handleInstallMarketeamStarterKit : undefined
            }
            feedKreatifStarterReady={
              isSuperAdmin && isOwnWorkspace
                ? {
                    hasBrand: visibleBrands.some((b) => b.id === FEEDKREATIF_BRAND_ID),
                    missingCarouselCount: FEEDKREATIF_STARTER_QUEUE_IDS.filter(
                      (id) => !visibleQueueItems.some((q) => q.id === id)
                    ).length,
                  }
                : undefined
            }
            onInstallFeedKreatifStarterKit={
              isSuperAdmin && isOwnWorkspace ? handleInstallFeedKreatifStarterKit : undefined
            }
            obeeAcademyStarterReady={
              isSuperAdmin && isOwnWorkspace
                ? {
                    hasBrand: visibleBrands.some(
                      (b) =>
                        b.id === OBEE_ACADEMY_BRAND_ID ||
                        b.brandName.trim().toLowerCase().includes('obeeacademy')
                    ),
                    missingCarouselCount: OBEE_ACADEMY_STARTER_QUEUE_IDS.filter(
                      (id) => !visibleQueueItems.some((q) => q.id === id)
                    ).length,
                    needsVisualUpgrade: needsObeeAcademyVisualUpgrade(
                      visibleBrands.find(
                        (b) =>
                          b.id === OBEE_ACADEMY_BRAND_ID ||
                          b.brandName.trim().toLowerCase().includes('obeeacademy')
                      )
                    ),
                  }
                : undefined
            }
            onInstallObeeAcademyStarterKit={
              isSuperAdmin && isOwnWorkspace ? handleInstallObeeAcademyStarterKit : undefined
            }
            buktiIndonesiaStarterReady={
              isSuperAdmin && isOwnWorkspace
                ? {
                    hasBrand: visibleBrands.some((b) => isBuktiIndonesiaBrand(b)),
                    missingQueueCount: BUKTI_INDONESIA_STARTER_QUEUE_IDS.filter(
                      (id) => !visibleQueueItems.some((q) => q.id === id)
                    ).length,
                    needsBlueprintUpgrade: needsBuktiIndonesiaUpgrade(
                      visibleBrands.find((b) => isBuktiIndonesiaBrand(b))
                    ),
                  }
                : undefined
            }
            onInstallBuktiIndonesiaStarterKit={
              isSuperAdmin && isOwnWorkspace ? handleInstallBuktiIndonesiaStarterKit : undefined
            }
            kaidahKerjaStarterReady={
              (isSuperAdmin || !cloudUser) && isOwnWorkspace
                ? {
                    hasBrand: visibleBrands.some((b) => isKaidahKerjaBrand(b)),
                    missingQueueCount: KAIDAH_KERJA_STARTER_QUEUE_IDS.filter(
                      (id) => !visibleQueueItems.some((q) => q.id === id)
                    ).length,
                    needsBlueprintUpgrade: needsKaidahKerjaUpgrade(
                      visibleBrands.find((b) => isKaidahKerjaBrand(b))
                    ),
                  }
                : undefined
            }
            onInstallKaidahKerjaStarterKit={
              (isSuperAdmin || !cloudUser) && isOwnWorkspace
                ? handleInstallKaidahKerjaStarterKit
                : undefined
            }
            onSyncDriveFolderId={handleSyncDriveFolderId}
            onSelectBrand={(id) => handleSelectBrand(id, false)}
            onSaveBrand={handleSaveBrand}
            onCreateBrand={handleCreateBrand}
            onDeleteBrand={handleDeleteBrand}
            onExportWorkspaceBackup={handleExportWorkspaceBackup}
            onRestoreWorkspaceBackup={handleRestoreWorkspaceBackup}
            onOpenPeriodicBrandAudit={() => {
              setPendingAnalystLabMode('brand-consistency');
              setActiveTab('analyst');
            }}
            onNotify={notify}
          />
        )}

        {activeTab === 'research' && (
          <ResearchRadarView
            activeBrand={activeBrand}
            store={researchRadarStore}
            queueItems={visibleQueueItems}
            performanceReports={visiblePerformanceReports}
            canEdit={effectiveWorkspaceRole !== 'viewer'}
            onUpdatePlaybook={handleUpdateAlgorithmPlaybook}
            onSaveAlgorithmReport={handleSaveAlgorithmReport}
            onSaveCompetitorReport={handleSaveCompetitorReport}
            onSaveAudienceReport={handleSaveAudienceReport}
            onAddQueueItem={(item) => handleAddQueueItems([item])}
            onJumpToQueue={() => setActiveTab('queue')}
            onNotify={notify}
          />
        )}

        {activeTab === 'seo' && (
          <SeoStudioView
            activeBrand={activeBrand}
            campaigns={visibleCampaigns}
            queueItems={visibleQueueItems}
            initialQueueItemId={pendingSeoQueueItemId}
            onConsumeInitialQueueItem={() => setPendingSeoQueueItemId(null)}
            onAddQueueItems={handleAddQueueItems}
            onNotify={notify}
          />
        )}

        {activeTab === 'analyst' && (
          <AnalystView
            brands={visibleBrands}
            activeBrand={activeBrand}
            campaigns={visibleCampaigns}
            queueItems={visibleQueueItems}
            performanceReports={visiblePerformanceReports}
            workspaceName={activeSharedMembership?.workspaceName || ownWorkspaceName}
            canEdit={effectiveWorkspaceRole !== 'viewer'}
            initialLabMode={pendingAnalystLabMode}
            onConsumeInitialLabMode={() => setPendingAnalystLabMode(null)}
            onSavePerformanceReport={handleSavePerformanceReport}
            onDeletePerformanceReport={handleDeletePerformanceReport}
            onUpdateQueueItem={handleUpdateQueueItem}
            onAddQueueItems={handleAddQueueItems}
            onOpenPosterInVisualStudio={handleOpenPosterInVisualStudio}
            subscriptionAccess={subscriptionAccess}
            onRequestUpgrade={openUpgradeModal}
            onNotify={notify}
          />
        )}

        {activeTab === 'queue' && (
          <ContentQueueView
            brands={visibleBrands}
            activeBrand={activeBrand}
            allowedBrandNames={allowedBrandNames}
            onSelectBrand={(id) => handleSelectBrand(id, false)}
            onSaveBrand={handleSaveBrand}
            campaigns={visibleCampaigns}
            items={visibleQueueItems}
            workspaceRole={effectiveWorkspaceRole}
            reviewerLabel={cloudIdentity.displayName || cloudIdentity.email || 'Tim / Klien'}
            onUpdateItem={handleUpdateQueueItem}
            onBulkUpdateItems={handleBulkUpdateQueueItems}
            onAddItem={(item) => handleAddQueueItems([item])}
            onAddItems={handleAddQueueItems}
            onDeleteItem={handleDeleteQueueItem}
            onBulkDeleteItems={handleBulkDeleteQueueItems}
            onSubmitItemReview={handleSubmitQueueItemReview}
            onSendToSeoStudio={handleOpenQueueItemInSeo}
            calendarsByBrand={visibleCalendarsByBrand}
            onSaveCalendar={handleSaveCalendar}
            webhookProfiles={webhookProfiles}
            onChangeWebhookProfiles={handleChangeWebhookProfiles}
            webhookSyncStatus={webhookSyncStatus}
            webhookSyncError={webhookSyncError}
            webhookLastSyncedAt={webhookLastSyncedAt}
            onSaveWebhookProfilesNow={handleSaveWebhookProfilesNow}
            onReloadWebhookProfilesFromCloud={handleReloadWebhookProfilesFromCloud}
            authTokensByScope={authTokensByScope}
            onChangeAuthToken={(scopeKey, token) =>
              setAuthTokensByScope((prev) => ({ ...prev, [scopeKey]: token }))
            }
            webhookLogs={webhookLogs}
            onAppendWebhookLog={handleAppendWebhookLog}
            autoPublishScheduler={autoPublishScheduler}
            cloudWorkspaceId={
              cloudUser && cloudIdentity.isVerified ? effectiveWorkspaceId : null
            }
            onSyncVisualDraft={handleSyncQueueVisualDraft}
            onSyncDriveFolderId={handleSyncDriveFolderId}
            initialSelectedItemId={pendingQueueVisualItemId}
            onConsumeInitialSelectedItem={() => setPendingQueueVisualItemId(null)}
            researchRadarStore={researchRadarStore}
            onSyncAllBrandsResearchMemory={handleSyncAllBrandsResearchMemory}
            isSuperAdmin={isSuperAdmin && isOwnWorkspace}
            subscriptionAccess={subscriptionAccess}
            onRequestUpgrade={openUpgradeModal}
            onNotify={notify}
          />
        )}

        {activeTab === 'blueprint' && <BlueprintView />}

        {activeTab === 'guide' && (
          <GuideView
            onNavigate={setActiveTab}
            isSuperAdmin={isSuperAdmin && isOwnWorkspace}
            billingConfig={billingConfig}
            onInsertMarketeamSaasSeries={handleInsertMarketeamSaasSeries}
            existingSaasSeriesCount={
              visibleQueueItems.filter((item) => item.id.startsWith('queue_lalu_saas_ep')).length
            }
          />
        )}

        {activeTab === 'admin' && isSuperAdmin && (
          <SaasAdminView billingConfig={billingConfig} onNotify={notify} />
        )}
          </Suspense>
        )}
      </main>

      <OfflineIndicator />

      <Suspense fallback={null}>
        {teamModalOpen && cloudUser && (
          <TeamWorkspaceModal
            currentUser={{
              uid: cloudUser.uid,
              email: cloudIdentity.email || '',
              displayName: cloudIdentity.displayName || cloudIdentity.email || 'Akun Google',
            }}
            ownWorkspaceName={ownWorkspaceName}
            activeWorkspaceId={effectiveWorkspaceId || cloudUser.uid}
            activeWorkspaceRole={activeWorkspaceRole}
            isPureTeamAssistant={isPureTeamAssistant}
            ownerBrands={(isOwnWorkspace ? brands : loadBrands()).map((b) => ({
              id: b.id,
              brandName: b.brandName,
              industryNiche: b.industryNiche,
            }))}
            ownedMembers={ownedMembers}
            incomingMemberships={mergedIncomingMemberships}
            initialError={inviteResolveError}
            onRefreshAuth={() => void handleCloudSignIn(true)}
            onSwitchGoogleAccount={() => void handleCloudSignIn(true)}
            onSaveWorkspaceName={handleSaveStudioWorkspaceName}
            onInviteMember={handleInviteTeamMember}
            onResendInvite={handleResendTeamInvite}
            onUpdateMemberRole={handleUpdateTeamMemberRole}
            onUpdateMemberBrandAccess={handleUpdateTeamMemberBrandAccess}
            onRevokeMember={handleRevokeTeamMember}
            onAcceptInvite={handleAcceptWorkspaceInvite}
            onJoinByInviteCode={handleJoinByInviteInput}
            onSwitchWorkspace={(targetId) => {
              const goingOwn = targetId === cloudUser.uid;
              if (goingOwn && isPureTeamAssistant) {
                notify(
                  'Akun Asisten hanya diizinkan bekerja di dalam Workspace Tim yang disediakan pemilik.'
                );
                return;
              }
              setExplicitOwnWorkspace(goingOwn);
              setActiveWorkspaceId(targetId);
              try {
                if (goingOwn) {
                  window.localStorage.setItem(`marketeam_explicit_own_ws_v1_${cloudUser.uid}`, '1');
                } else {
                  window.localStorage.removeItem(`marketeam_explicit_own_ws_v1_${cloudUser.uid}`);
                }
                window.localStorage.setItem(
                  `marketeam_active_workspace_v1_${cloudUser.uid}`,
                  targetId
                );
              } catch {
                // ignore
              }
              const targetName =
                goingOwn
                  ? ownWorkspaceName
                  : mergedIncomingMemberships.find((m) => m.workspaceId === targetId)
                      ?.workspaceName || 'Workspace Bersama';
              notify(`Beralih ke "${targetName}"...`);
            }}
            onLeaveWorkspace={handleLeaveSharedWorkspace}
            onNotify={notify}
            onClose={() => {
              setInviteResolveError(null);
              setTeamModalOpen(false);
            }}
          />
        )}

        {remoteScannerOpen && (
          <TeleprompterRemoteScannerModal
            workspaceId={effectiveWorkspaceId || cloudUser?.uid || null}
            isSignedIn={Boolean(cloudUser && cloudIdentity.isVerified)}
            isAuthBusy={isCloudBusy}
            onSignIn={() => void handleCloudSignIn()}
            onConnect={(target) => {
              setRemoteScannerOpen(false);
              setRemoteTarget(target);
              setRemoteRouteActive(true);
            }}
            onClose={() => setRemoteScannerOpen(false)}
          />
        )}

        {upgradeModalOpen && (
          <SubscriptionUpgradeModal
            isOpen={upgradeModalOpen}
            onClose={() => setUpgradeModalOpen(false)}
            access={subscriptionAccess}
            billingConfig={billingConfig}
            userEmail={cloudIdentity.email || ''}
            reasonMessage={upgradeModalReason}
            onSignInGoogle={() => {
              setUpgradeModalOpen(false);
              void handleCloudSignIn();
            }}
          />
        )}
      </Suspense>

      {apiRetryNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[80] w-[calc(100%-2rem)] max-w-md px-4 py-3 bg-[#162A47] text-white rounded-xl border border-[#F59E0B]/60 shadow-xl flex items-start gap-3"
        >
          <Loader2 className="w-4 h-4 text-[#FBBF24] animate-spin shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#FDE68A]">
              <span>Antrean AI Otomatis · Coba Ulang {apiRetryNotice.attempt}/{apiRetryNotice.maxRetries}</span>
              <span className="tabular-nums font-bold text-white">
                {apiRetryNotice.waitSec > 0 ? `${apiRetryNotice.waitSec} dtk` : 'Memproses...'}
              </span>
            </div>
            <p className="text-[11px] text-slate-200 mt-0.5 leading-snug">
              {apiRetryNotice.waitSec > 0
                ? `${apiRetryNotice.reason}. Melanjutkan otomatis dalam ${apiRetryNotice.waitSec} detik — tidak perlu klik ulang.`
                : 'Sedang melanjutkan permintaan AI secara otomatis...'}
            </p>
          </div>
        </div>
      )}

      {swUpdateHandler && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 z-[75] w-[calc(100%-2rem)] max-w-sm px-4 py-3 bg-[#162A47] text-white rounded-xl border border-[#E87D1E]/60 shadow-xl flex items-start gap-3"
        >
          <RefreshCw
            className={`w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5 ${isApplyingSwUpdate ? 'animate-spin' : ''}`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white">Pembaruan MARKETEAM tersedia</p>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
              Aplikasi tidak akan memuat ulang otomatis agar draf yang sedang dikerjakan tetap aman.
            </p>
            <div className="flex items-center gap-2 mt-2.5">
              <button
                type="button"
                disabled={isApplyingSwUpdate}
                onClick={async () => {
                  setIsApplyingSwUpdate(true);
                  try {
                    await flushDebouncedCloudWritesAsync();
                    await swUpdateHandler(true);
                  } finally {
                    setIsApplyingSwUpdate(false);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-[#E87D1E] hover:bg-[#D06B14] text-white text-[11px] font-semibold transition-colors disabled:opacity-60"
              >
                {isApplyingSwUpdate ? 'Menyimpan & Memuat Ulang...' : 'Simpan & Perbarui'}
              </button>
              <button
                type="button"
                disabled={isApplyingSwUpdate}
                onClick={() => setSwUpdateHandler(null)}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 text-[11px] font-medium transition-colors"
              >
                Nanti
              </button>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup pemberitahuan pembaruan"
            onClick={() => setSwUpdateHandler(null)}
            className="text-slate-400 hover:text-white p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pwa-toast-position fixed z-50 max-w-sm px-4 py-3 bg-[#162A47] text-white text-xs font-medium rounded-xl border border-[#2A456D] shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
