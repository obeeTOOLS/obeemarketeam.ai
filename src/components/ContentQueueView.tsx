import {
  AlertTriangle,
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  ArrowUpDown,
  AtSign,
  Bot,
  Briefcase,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  ClipboardList,
  Clock,
  CloudDownload,
  Copy,
  CopyPlus,
  Download,
  ExternalLink,
  FileDown,
  Film,
  Image as ImageIcon,
  ImagePlus,
  LayoutGrid,
  ListChecks,
  Loader2,
  Lock,
  MessageSquareText,
  MonitorPlay,
  MoreVertical,
  Newspaper,
  Plus,
  QrCode,
  RefreshCw,
  Repeat,
  Scissors,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Table2,
  Trash2,
  Undo2,
  Webhook,
  Wrench,
  X,
  Youtube,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import {
  fetchWebhookScheduleMode,
  requestCancelCloudWebhookSchedule,
  requestCloudWebhookSchedule,
  requestGuardrailAudit,
  requestInstagramCaptionPolish,
  requestWebhookPublish,
  type WebhookScheduleModeInfo,
} from '../lib/apiClient';
import { auth } from '../lib/firebase';
import {
  exportJsonFile,
  exportQueueToCsv,
  exportQueueToMarkdown,
} from '../lib/exporters';
import {
  buildObeeMotionClipboardFallback,
  buildObeeMotionDeepLink,
  buildObeeMotionExportItems,
  DEFAULT_CUTFLOW_STUDIO_URL,
  DEFAULT_OBEEMOTION_STUDIO_URL,
  DEFAULT_OBEEMOTION_URL,
  isGeminiCanvasUrl,
  loadSavedCutFlowStudioUrl,
  loadSavedObeeMotionStudioUrl,
  loadSavedObeeMotionUrl,
  normalizeObeeMotionUrl,
  saveCutFlowStudioUrl,
  saveObeeMotionStudioUrl,
  saveObeeMotionUrl,
} from '../lib/obeeMotionBridge';
import {
  buildBusinessMachineMicroToolDeepLink,
  buildMicroToolContentFromQueueItem,
  resolveBrandForQueueItem,
} from '../lib/businessMachineBridge';
import {
  clearLocalVisualDraft,
  loadAllLocalVisualDrafts,
  saveLocalVisualDraft,
  subscribeLocalVisualDraftChanges,
  type LocalVisualDraftEntry,
} from '../lib/visualDraftCache';
import type { AutoPublishSchedulerState } from '../hooks/useAutoPublishScheduler';
import type { WorkspaceRole } from '../lib/teamSync';
import {
  getFeatureUpgradeMessage,
  type SubscriptionAccessEvaluation,
} from '../shared/saasTypes';
import {
  buildScheduledWibInfo,
  extractScheduledTimeFromString,
  formatScheduledCountdown,
  formatVideoDuration,
  getBrandModeLabel,
  getBrandVisualIdentity,
  getWibOffsetYmd,
  getWibTodayYmd,
  normalizeScheduledTime,
  resolveBrandMode,
  resolveVideoPublishTargets,
  type ApprovalState,
  type BrandBrain,
  type BrandWebhookOverride,
  type CampaignKit,
  type ContentCalendarOutput,
  type ContentQueueItem,
  type GuardrailCheckOutput,
  type QueueStatus,
  type QueueVisualDraft,
  type ReelsLeadCopyOutput,
  type VideoPublishTarget,
  type WebhookConfig,
  type WebhookDispatchLog,
  type WebhookProfilesStore,
} from '../shared/marketingTypes';
import { AutoPublishScheduleCard } from './AutoPublishScheduleCard';
import { BulkAutoScheduleModal } from './BulkAutoScheduleModal';
import {
  BulkTransferBrandModal,
  transformQueueItemForBrandTransfer,
  type BulkTransferBrandOptions,
} from './BulkTransferBrandModal';
import { AgencyHubModal } from './AgencyHubModal';
import { BusinessMachineImportModal } from './BusinessMachineImportModal';
import { DailyCommandCenterPanel } from './DailyCommandCenterPanel';
import { InstagramTagCollabPanel } from './InstagramTagCollabPanel';
import { MobileHandoffModal } from './MobileHandoffModal';
import { NewsToContentModal } from './NewsToContentModal';
import QueueCleanupModal from './QueueCleanupModal';
import { ProductionBriefModal } from './ProductionBriefModal';
import { QStashRecoveryModal } from './QStashRecoveryModal';
import { QuickDailyStoryModal } from './QuickDailyStoryModal';
import { QueueActionMenu } from './QueueActionMenu';
import { extractScheduledYmd, QueueCalendarGrid } from './QueueCalendarGrid';
import { RepurposeModal } from './RepurposeModal';
import { SocialFeedPreviewModal } from './SocialFeedPreviewModal';
import type { TeleprompterStudioTab } from './TeleprompterModal';
import { YoutubeToContentModal } from './YoutubeToContentModal';
import type { ResearchRadarStore } from '../shared/marketingTypes';

const ContentCalendarPanel = lazyWithRetry(() =>
  import('./ContentCalendarPanel').then((m) => ({ default: m.ContentCalendarPanel }))
);
const QueueVisualStudio = lazyWithRetry(() =>
  import('./QueueVisualStudio').then((m) => ({ default: m.QueueVisualStudio }))
);
const TeleprompterModal = lazyWithRetry(() =>
  import('./TeleprompterModal').then((m) => ({ default: m.TeleprompterModal }))
);
const ThreadsStudioPanel = lazyWithRetry(() =>
  import('./ThreadsStudioPanel').then((m) => ({ default: m.ThreadsStudioPanel }))
);
const VideoReelsStudioPanel = lazyWithRetry(() =>
  import('./VideoReelsStudioPanel').then((m) => ({ default: m.VideoReelsStudioPanel }))
);
const WebhookPublishPanel = lazyWithRetry(() =>
  import('./WebhookPublishPanel').then((m) => ({ default: m.WebhookPublishPanel }))
);

function QueueSubPanelFallback({ label }: { label: string }) {
  return (
    <div className="my-4 p-5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl flex items-center justify-center gap-2 text-xs font-medium text-[#475569]">
      <Loader2 className="w-4 h-4 animate-spin text-[#E87D1E]" aria-hidden="true" />
      <span>Memuat {label}...</span>
    </div>
  );
}

interface ContentQueueViewProps {
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  allowedBrandNames?: string[];
  onSelectBrand: (id: string) => void;
  onSaveBrand?: (brand: BrandBrain) => void;
  campaigns: CampaignKit[];
  items: ContentQueueItem[];
  workspaceRole?: WorkspaceRole;
  reviewerLabel?: string;
  onUpdateItem: (item: ContentQueueItem) => void;
  onBulkUpdateItems?: (items: ContentQueueItem[]) => void;
  onAddItem: (item: ContentQueueItem) => void;
  onAddItems: (items: ContentQueueItem[]) => void;
  onDeleteItem: (id: string) => void;
  onBulkDeleteItems?: (ids: string[]) => void;
  onSubmitItemReview?: (
    itemId: string,
    review: {
      approvalState: ApprovalState;
      reviewNotes: string;
      alsoPromoteStatus?: boolean;
    }
  ) => void;
  onSendToSeoStudio?: (item: ContentQueueItem) => void;
  calendarsByBrand: Record<string, ContentCalendarOutput>;
  onSaveCalendar: (brandId: string, calendar: ContentCalendarOutput) => void;
  webhookProfiles: WebhookProfilesStore;
  onChangeWebhookProfiles: (
    updater: (prev: WebhookProfilesStore) => WebhookProfilesStore
  ) => void;
  webhookSyncStatus?: 'idle' | 'saving' | 'saved' | 'error';
  webhookSyncError?: string | null;
  webhookLastSyncedAt?: string | null;
  onSaveWebhookProfilesNow?: () => Promise<void>;
  onReloadWebhookProfilesFromCloud?: () => Promise<void>;
  authTokensByScope: Record<string, string>;
  onChangeAuthToken: (scopeKey: string, token: string) => void;
  webhookLogs: WebhookDispatchLog[];
  onAppendWebhookLog: (entry: WebhookDispatchLog) => void;
  autoPublishScheduler: AutoPublishSchedulerState;
  cloudWorkspaceId?: string | null;
  onSyncVisualDraft?: (itemId: string, visualDraft: QueueVisualDraft) => void;
  onSyncDriveFolderId?: (folderId: string) => void;
  initialSelectedItemId?: string | null;
  onConsumeInitialSelectedItem?: () => void;
  researchRadarStore?: ResearchRadarStore;
  onSyncAllBrandsResearchMemory?: () => number;
  isSuperAdmin?: boolean;
  subscriptionAccess?: SubscriptionAccessEvaluation;
  onRequestUpgrade?: (reason?: string) => void;
  onNotify: (message: string) => void;
}

type StatusFilterOption = 'All' | 'PendingProduction' | QueueStatus | 'Archived';
type DateHorizonOption = 'all' | 'today' | 'week' | 'unscheduled';
type ScheduleSortOption = 'updated-desc' | 'schedule-asc' | 'schedule-desc';
type AutoArchiveDaysOption = 7 | 14 | 30 | 0;

const AUTO_ARCHIVE_STORAGE_KEY = 'marketeam_queue_auto_archive_days';

function loadAutoArchiveDaysPreference(): AutoArchiveDaysOption {
  try {
    const raw = localStorage.getItem(AUTO_ARCHIVE_STORAGE_KEY);
    if (raw === '0') return 0;
    if (raw === '14') return 14;
    if (raw === '30') return 30;
    if (raw === '7') return 7;
  } catch {
    // ignore storage errors
  }
  return 7;
}

function isItemAutoArchived(
  item: ContentQueueItem,
  autoArchiveDays: AutoArchiveDaysOption,
  nowMs: number
): boolean {
  if (autoArchiveDays <= 0 || item.status !== 'Published') return false;
  const pubMs = item.publishedAt ? Date.parse(item.publishedAt) : Number.NaN;
  const schedMs = buildScheduledWibInfo(item.scheduledFor, item.scheduledTime)?.ms ?? Number.NaN;
  const updMs = item.updatedAt ? Date.parse(item.updatedAt) : Number.NaN;
  const refMs = Number.isFinite(pubMs) ? pubMs : Number.isFinite(schedMs) ? schedMs : updMs;
  if (!Number.isFinite(refMs)) return false;
  return nowMs - refMs >= autoArchiveDays * 24 * 60 * 60 * 1000;
}

function getItemScheduleSortKey(item: ContentQueueItem): string | null {
  const ymd = extractScheduledYmd(item.scheduledFor);
  if (!ymd) return null;
  const rawTime = item.scheduledTime || extractScheduledTimeFromString(item.scheduledFor) || '';
  const hhmm = rawTime ? normalizeScheduledTime(rawTime) : '00:00';
  return `${ymd}T${hhmm}`;
}

function getTodayYmd(): string {
  return getWibTodayYmd();
}

function getOffsetYmd(daysAhead: number): string {
  return getWibOffsetYmd(daysAhead);
}

const STATUS_FILTERS: Array<{ id: StatusFilterOption; label: string }> = [
  { id: 'All', label: 'Semua' },
  { id: 'PendingProduction', label: 'Menunggu Produksi' },
  { id: 'Draft', label: 'Draft' },
  { id: 'In Production', label: 'In Production' },
  { id: 'Approved', label: 'Approved' },
  { id: 'Scheduled', label: 'Scheduled' },
  { id: 'Published', label: 'Published' },
  { id: 'Archived', label: 'Arsip' },
];

function formatShortDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Jakarta',
  });
}

function formatShortScheduledWib(scheduledFor?: string, scheduledTime?: string): string {
  const info = buildScheduledWibInfo(scheduledFor, scheduledTime);
  if (!info) return '';
  const d = new Date(info.ms);
  const shortDate = d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Jakarta',
  });
  return `${shortDate} ${info.timeWib} WIB`;
}

function findMatchedAvoidWords(text: string, avoidWords: string[]): string[] {
  const lower = text.toLowerCase();
  return avoidWords.filter((w) => {
    const clean = w.trim().toLowerCase();
    return clean.length > 0 && lower.includes(clean);
  });
}

function isSafeQueueThumbSrc(src: string | undefined): src is string {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/api/media/') ||
    /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)
  );
}

interface QueueRowVisualMeta {
  thumbCandidates: string[];
  hasAttachedVisual: boolean;
  hasDraftWork: boolean;
  photoCount: number;
  slideCount: number;
  isCarousel: boolean;
}

function resolveQueueRowVisualMeta(
  item: ContentQueueItem,
  localEntry?: LocalVisualDraftEntry
): QueueRowVisualMeta {
  const remoteDraft = item.visualDraft;
  const localDraft = localEntry?.draft;
  const remoteMs = remoteDraft?.savedAt ? Date.parse(remoteDraft.savedAt) || 0 : 0;
  const localMs = localDraft?.savedAt
    ? Date.parse(localDraft.savedAt) || localEntry?.updatedAtMs || 0
    : localEntry?.updatedAtMs || 0;
  const activeDraft = localDraft && localMs >= remoteMs ? localDraft : remoteDraft ?? localDraft;

  const seen = new Set<string>();
  const thumbCandidates: string[] = [];
  const pushCandidate = (url: string | undefined) => {
    if (!isSafeQueueThumbSrc(url)) return;
    const clean = url.trim();
    if (!seen.has(clean)) {
      seen.add(clean);
      thumbCandidates.push(clean);
    }
  };

  pushCandidate(item.imageUrl);
  if (Array.isArray(item.carouselImageUrls)) {
    for (const u of item.carouselImageUrls) {
      pushCandidate(u);
      if (thumbCandidates.length >= 2) break;
    }
  }

  const draftSlides = activeDraft?.carousel?.slides ?? [];
  if (draftSlides.length > 0) {
    const coverSlide = draftSlides[0];
    pushCandidate(coverSlide?.renderedImageUrl);
    pushCandidate(coverSlide?.preservedSavedImageUrl);
  }
  pushCandidate(localEntry?.coverThumbDataUrl);
  if (draftSlides.length > 0) {
    pushCandidate(draftSlides[0]?.photoDataUrl);
    pushCandidate(draftSlides[0]?.secondaryPhotoDataUrl);
    for (const slide of draftSlides) {
      pushCandidate(slide?.renderedImageUrl);
      pushCandidate(slide?.preservedSavedImageUrl);
      pushCandidate(slide?.photoDataUrl);
      pushCandidate(slide?.secondaryPhotoDataUrl);
      if (thumbCandidates.length >= 6) break;
    }
  }
  pushCandidate(activeDraft?.single?.bgPhotoUrl);

  const attachedCarouselCount = Array.isArray(item.carouselImageUrls)
    ? item.carouselImageUrls.filter((u) => isSafeQueueThumbSrc(u)).length
    : 0;
  const hasAttachedVisual = Boolean(
    isSafeQueueThumbSrc(item.imageUrl) || attachedCarouselCount > 0
  );

  let photoCount = 0;
  if (draftSlides.length > 0) {
    for (const slide of draftSlides) {
      if (
        isSafeQueueThumbSrc(slide?.photoDataUrl) ||
        isSafeQueueThumbSrc(slide?.secondaryPhotoDataUrl) ||
        isSafeQueueThumbSrc(slide?.preservedSavedImageUrl)
      ) {
        photoCount += 1;
      }
    }
  }
  if (photoCount === 0 && isSafeQueueThumbSrc(activeDraft?.single?.bgPhotoUrl)) {
    photoCount = 1;
  }

  const hasDraftWork = Boolean(
    activeDraft || isSafeQueueThumbSrc(localEntry?.coverThumbDataUrl)
  );
  const slideCount =
    attachedCarouselCount > 1
      ? attachedCarouselCount
      : activeDraft?.mode === 'carousel' && draftSlides.length > 1
        ? draftSlides.length
        : 0;
  const isCarousel = slideCount > 1;

  return {
    thumbCandidates,
    hasAttachedVisual,
    hasDraftWork,
    photoCount,
    slideCount,
    isCarousel,
  };
}

function QueueRowCoverThumb({
  meta,
  brandPrimaryColor,
  brandAccentColor,
  size = 'sm',
}: {
  meta: QueueRowVisualMeta;
  brandPrimaryColor: string;
  brandAccentColor: string;
  size?: 'sm' | 'md';
}) {
  const candidatesKey = meta.thumbCandidates.join('|');
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [candidatesKey]);

  const activeSrc = meta.thumbCandidates[candidateIdx];
  const sizeClass = size === 'md' ? 'w-11 h-11 rounded-lg' : 'w-10 h-10 rounded-lg mt-0.5';

  if (activeSrc) {
    return (
      <div
        className={`relative ${sizeClass} overflow-hidden shrink-0 bg-[#FAF6F0] border ${
          meta.hasAttachedVisual
            ? 'border-[#1A7A62]/50 shadow-[0_1px_3px_rgba(26,122,98,0.16)]'
            : 'border-[#E87D1E]/65 shadow-[0_1px_3px_rgba(232,125,30,0.16)]'
        }`}
        title={
          meta.hasAttachedVisual
            ? 'Cover visual sudah terlampir di Content Queue'
            : 'Preview draft visual / foto yang sudah dikerjakan'
        }
      >
        <img
          src={activeSrc}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setCandidateIdx((prev) => prev + 1)}
          className="w-full h-full object-cover block"
        />
        {meta.isCarousel && (
          <span className="absolute bottom-0.5 right-0.5 px-1 py-px text-[9px] font-bold leading-none rounded bg-[#162A47]/85 text-white tabular-nums">
            {meta.slideCount}
          </span>
        )}
        {!meta.hasAttachedVisual && (
          <span
            className="absolute top-0.5 left-0.5 w-2 h-2 rounded-full bg-[#E87D1E] ring-1 ring-white"
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  if (meta.hasAttachedVisual || meta.hasDraftWork) {
    return (
      <div
        className={`relative ${sizeClass} flex items-center justify-center shrink-0 border ${
          meta.hasAttachedVisual ? 'border-[#1A7A62]/50' : 'border-[#E87D1E]/65'
        }`}
        style={{ backgroundColor: brandPrimaryColor || '#162A47' }}
        title={
          meta.hasAttachedVisual
            ? 'Visual sudah terlampir (klik untuk buka Visual Studio)'
            : 'Draft visual sudah dikerjakan (klik untuk lanjutkan)'
        }
      >
        <ImageIcon className="w-4 h-4 text-white/90" />
        <span
          className="absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full ring-1 ring-white"
          style={{
            backgroundColor: meta.hasAttachedVisual ? '#1A7A62' : brandAccentColor || '#E87D1E',
          }}
          aria-hidden="true"
        />
      </div>
    );
  }

  return null;
}

export function ContentQueueView({
  brands,
  activeBrand,
  allowedBrandNames,
  onSelectBrand,
  onSaveBrand,
  campaigns,
  items,
  workspaceRole = 'owner',
  onUpdateItem,
  onBulkUpdateItems,
  onAddItem,
  onAddItems,
  onDeleteItem,
  onBulkDeleteItems,
  onSubmitItemReview,
  onSendToSeoStudio,
  calendarsByBrand,
  onSaveCalendar,
  webhookProfiles,
  onChangeWebhookProfiles,
  webhookSyncStatus = 'idle',
  webhookSyncError = null,
  webhookLastSyncedAt = null,
  onSaveWebhookProfilesNow,
  onReloadWebhookProfilesFromCloud,
  authTokensByScope,
  onChangeAuthToken,
  webhookLogs,
  onAppendWebhookLog,
  autoPublishScheduler,
  cloudWorkspaceId,
  onSyncVisualDraft,
  onSyncDriveFolderId,
  initialSelectedItemId,
  onConsumeInitialSelectedItem,
  researchRadarStore,
  onSyncAllBrandsResearchMemory,
  isSuperAdmin = false,
  subscriptionAccess,
  onRequestUpgrade,
  onNotify,
}: ContentQueueViewProps) {
  const isViewer = workspaceRole === 'viewer';
  const canEdit = !isViewer;
  const canBulkOps = subscriptionAccess ? subscriptionAccess.features.bulk_operations : true;
  const canEcosystemBridge = subscriptionAccess
    ? subscriptionAccess.features.ecosystem_bridge
    : true;
  const handleLockedBulkOps = () => {
    const msg = getFeatureUpgradeMessage('bulk_operations');
    if (onRequestUpgrade) onRequestUpgrade(msg);
    else onNotify(msg);
  };
  const handleLockedEcosystemBridge = () => {
    const msg = getFeatureUpgradeMessage('ecosystem_bridge');
    if (onRequestUpgrade) onRequestUpgrade(msg);
    else onNotify(msg);
  };

  const [subTab, setSubTab] = useState<'queue' | 'threads' | 'calendar' | 'webhook'>('queue');
  const [threadsSourceItem, setThreadsSourceItem] = useState<ContentQueueItem | null>(null);
  const threadsItemCount = useMemo(
    () => items.filter((it) => it.channel.trim().toLowerCase() === 'threads').length,
    [items]
  );
  const [queueDisplayMode, setQueueDisplayMode] = useState<'table' | 'calendar'>('table');
  const [statusFilter, setStatusFilter] = useState<StatusFilterOption>('All');
  const [autoArchiveDays, setAutoArchiveDays] = useState<AutoArchiveDaysOption>(() =>
    loadAutoArchiveDaysPreference()
  );
  const [dateHorizon, setDateHorizon] = useState<DateHorizonOption>('all');
  const [scheduleSort, setScheduleSort] = useState<ScheduleSortOption>('updated-desc');
  const [channelFilter, setChannelFilter] = useState<string>('All');
  const [brandFilter, setBrandFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!initialSelectedItemId) return;
    const exists = items.some((it) => it.id === initialSelectedItemId);
    if (!exists) return;
    setSubTab('queue');
    setStatusFilter('All');
    setDateHorizon('all');
    setChannelFilter('All');
    setBrandFilter('All');
    setSearchQuery('');
    setSelectedId(initialSelectedItemId);
    onConsumeInitialSelectedItem?.();
  }, [initialSelectedItemId, items, onConsumeInitialSelectedItem]);
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const [bulkStatusTarget, setBulkStatusTarget] = useState<QueueStatus>('Approved');
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkScheduleOpen, setBulkScheduleOpen] = useState(false);
  const [bulkTransferOpen, setBulkTransferOpen] = useState(false);
  const [cleanupModalOpen, setCleanupModalOpen] = useState(false);
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [actionMenuItemId, setActionMenuItemId] = useState<string | null>(null);
  const [teleprompterItem, setTeleprompterItem] = useState<ContentQueueItem | null>(null);
  const [teleprompterInitialTab, setTeleprompterInitialTab] =
    useState<TeleprompterStudioTab>('prompter');
  const [repurposeItem, setRepurposeItem] = useState<ContentQueueItem | null>(null);
  const [briefModalOpen, setBriefModalOpen] = useState(false);
  const [recoveryModalOpen, setRecoveryModalOpen] = useState(false);
  const [agencyHubModalOpen, setAgencyHubModalOpen] = useState(false);
  const [newsModalOpen, setNewsModalOpen] = useState(false);
  const [youtubeModalOpen, setYoutubeModalOpen] = useState(false);
  const [businessMachineImportOpen, setBusinessMachineImportOpen] = useState(false);
  const [quickStoryModalOpen, setQuickStoryModalOpen] = useState(false);
  const [quickStoryBrandOverride, setQuickStoryBrandOverride] = useState<string | null>(null);
  const [handoffModalItemId, setHandoffModalItemId] = useState<string | null>(null);
  const [handoffHasUnsavedVisuals, setHandoffHasUnsavedVisuals] = useState(false);
  const [handoffUploadingVisuals, setHandoffUploadingVisuals] = useState(false);
  const handoffSyncFnRef = useRef<(() => Promise<void>) | undefined>(undefined);
  const [mobileExportOpen, setMobileExportOpen] = useState(false);
  const [mobileEditorActionsOpen, setMobileEditorActionsOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportingPdfId, setExportingPdfId] = useState<string | null>(null);
  const [obeeMotionUrl, setObeeMotionUrl] = useState<string>(() => loadSavedObeeMotionUrl());
  const [obeeMotionStudioUrl, setObeeMotionStudioUrl] = useState<string>(() =>
    loadSavedObeeMotionStudioUrl()
  );
  const [cutFlowStudioUrl, setCutFlowStudioUrl] = useState<string>(() =>
    loadSavedCutFlowStudioUrl()
  );
  const [obeeMotionModalOpen, setObeeMotionModalOpen] = useState(false);
  const [obeeMotionUrlDraft, setObeeMotionUrlDraft] = useState('');
  const [obeeMotionStudioUrlDraft, setObeeMotionStudioUrlDraft] = useState('');
  const [cutFlowStudioUrlDraft, setCutFlowStudioUrlDraft] = useState('');
  const [obeeMotionUrlError, setObeeMotionUrlError] = useState<string | null>(null);

  function openObeeMotionSettings() {
    setObeeMotionUrlDraft(obeeMotionUrl);
    setObeeMotionStudioUrlDraft(obeeMotionStudioUrl);
    setCutFlowStudioUrlDraft(cutFlowStudioUrl);
    setObeeMotionUrlError(null);
    setObeeMotionModalOpen(true);
  }

  function handleSaveObeeMotionUrl() {
    const normalizedKinetic = normalizeObeeMotionUrl(obeeMotionUrlDraft);
    const normalizedStudio = normalizeObeeMotionUrl(obeeMotionStudioUrlDraft);
    const normalizedCutFlow = normalizeObeeMotionUrl(cutFlowStudioUrlDraft);
    if (!normalizedKinetic) {
      setObeeMotionUrlError(
        'Masukkan URL KineticFlow yang valid, misal https://kinetikflow.vercel.app/'
      );
      return;
    }
    if (!normalizedStudio) {
      setObeeMotionUrlError(
        'Masukkan URL obeeMotion yang valid, misal https://obeemotion.vercel.app/'
      );
      return;
    }
    if (!normalizedCutFlow) {
      setObeeMotionUrlError(
        'Masukkan URL CutFlow yang valid, misal https://cutflow-drab.vercel.app/'
      );
      return;
    }
    const savedKinetic = saveObeeMotionUrl(normalizedKinetic);
    const savedStudio = saveObeeMotionStudioUrl(normalizedStudio);
    const savedCutFlow = saveCutFlowStudioUrl(normalizedCutFlow);
    setObeeMotionUrl(savedKinetic);
    setObeeMotionStudioUrl(savedStudio);
    setCutFlowStudioUrl(savedCutFlow);
    setObeeMotionUrlError(null);
    setObeeMotionModalOpen(false);
    onNotify('URL Studio Video (KineticFlow, obeeMotion & CutFlow) berhasil disimpan!');
  }

  function handleExportObeeMotionJson() {
    const selectedSet = new Set(selectedBulkIds);
    const targetItems =
      selectedSet.size > 0
        ? items.filter((it) => selectedSet.has(it.id))
        : filteredItems;
    if (targetItems.length === 0) {
      onNotify('Tidak ada item antrean untuk diekspor ke Studio Video.');
      return;
    }
    const payload = buildObeeMotionExportItems(targetItems, brands);
    const filename = `marketeam-video-studio-queue-${getWibTodayYmd()}.json`;
    exportJsonFile(payload, filename);
    onNotify(
      `${payload.length} konten diekspor ke ${filename} (siap diimpor ke KineticFlow, obeeMotion & CutFlow).`
    );
  }

  function getMicroToolUrlForItem(item: ContentQueueItem): string {
    return buildBusinessMachineMicroToolDeepLink(
      resolveBrandForQueueItem(item, brands, activeBrand),
      buildMicroToolContentFromQueueItem(item)
    ).url;
  }

  function handleObeeMotionDeepLinkClick(
    item: ContentQueueItem,
    e?: React.MouseEvent<HTMLAnchorElement>
  ) {
    if (!canEcosystemBridge) {
      e?.preventDefault();
      handleLockedEcosystemBridge();
      return;
    }
    const deepLink = buildObeeMotionDeepLink(obeeMotionUrl, item, brands);
    const fallbackText = buildObeeMotionClipboardFallback(deepLink.payload);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fallbackText).catch(() => {
        // ignore clipboard denial
      });
    }
    if (deepLink.isGeminiCanvasPreview) {
      onNotify(
        'Membuka KineticFlow (Canvas) & naskah tersalin ke clipboard. Ganti ke URL Vercel via tombol ⚙ agar Deep-Link terisi otomatis.'
      );
    } else if (deepLink.scriptTruncatedInUrl) {
      onNotify(
        'Membuka KineticFlow dengan Deep-Link! Naskah lengkap juga otomatis tersalin ke clipboard.'
      );
    } else {
      onNotify('Membuka KineticFlow dengan Brand, Judul, Naskah & CTA otomatis terisi.');
    }
  }

  function handleObeeMotionStudioDeepLinkClick(
    item: ContentQueueItem,
    e?: React.MouseEvent<HTMLAnchorElement>
  ) {
    if (!canEcosystemBridge) {
      e?.preventDefault();
      handleLockedEcosystemBridge();
      return;
    }
    const deepLink = buildObeeMotionDeepLink(obeeMotionStudioUrl, item, brands);
    const fallbackText = buildObeeMotionClipboardFallback(deepLink.payload);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fallbackText).catch(() => {
        // ignore clipboard denial
      });
    }
    if (deepLink.scriptTruncatedInUrl) {
      onNotify(
        'Membuka obeeMotion Studio dengan Deep-Link! Naskah lengkap juga otomatis tersalin ke clipboard.'
      );
    } else {
      onNotify(
        'Membuka obeeMotion Studio dengan Brand, Judul, Naskah, Warna Brand & CTA otomatis terisi.'
      );
    }
  }

  function handleCutFlowStudioDeepLinkClick(
    item: ContentQueueItem,
    e?: React.MouseEvent<HTMLAnchorElement>
  ) {
    if (!canEcosystemBridge) {
      e?.preventDefault();
      handleLockedEcosystemBridge();
      return;
    }
    const deepLink = buildObeeMotionDeepLink(cutFlowStudioUrl, item, brands);
    const fallbackText = buildObeeMotionClipboardFallback(deepLink.payload);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fallbackText).catch(() => {
        // ignore clipboard denial
      });
    }
    if (deepLink.scriptTruncatedInUrl) {
      onNotify(
        'Membuka CutFlow Studio dengan Deep-Link! Naskah lengkap juga otomatis tersalin ke clipboard.'
      );
    } else {
      onNotify(
        'Membuka CutFlow Studio dengan Brand, Judul, Naskah, Warna Brand & CTA otomatis terisi.'
      );
    }
  }

  function openMobileHandoffForItem(
    item: ContentQueueItem,
    options?: {
      hasUnsavedVisualChanges?: boolean;
      onSyncVisualsToCloud?: () => Promise<void>;
    }
  ) {
    handoffSyncFnRef.current = options?.onSyncVisualsToCloud;
    setHandoffHasUnsavedVisuals(Boolean(options?.hasUnsavedVisualChanges));
    setHandoffModalItemId(item.id);
  }

  async function handleExportQueueItemPdf(item: ContentQueueItem) {
    if (exportingPdfId) return;
    setExportingPdfId(item.id);
    try {
      const matchedBrand =
        brands.find((b) => b.brandName.toLowerCase() === item.brandName.toLowerCase()) ??
        activeBrand;
      const { exportQueueArticleToPdf } = await import('../lib/seoPdfExporter');
      const fileName = await exportQueueArticleToPdf(item, matchedBrand);
      onNotify(`File PDF "${fileName}" berhasil diunduh.`);
    } catch (err) {
      onNotify(
        err instanceof Error
          ? `Gagal mengekspor PDF: ${err.message}`
          : 'Gagal mengekspor konten ke PDF.'
      );
    } finally {
      setExportingPdfId(null);
    }
  }

  // Guardrail state per selected item
  const [checkingGuardrailId, setCheckingGuardrailId] = useState<string | null>(null);
  const [guardrailResults, setGuardrailResults] = useState<Record<string, GuardrailCheckOutput>>(
    {}
  );
  const [guardrailError, setGuardrailError] = useState<string | null>(null);

  const [sendingWebhookId, setSendingWebhookId] = useState<string | null>(null);
  const [pendingImmediateSendItem, setPendingImmediateSendItem] =
    useState<ContentQueueItem | null>(null);
  const [isSendingWebhookBatch, setIsSendingWebhookBatch] = useState(false);
  const [cloudScheduleMode, setCloudScheduleMode] = useState<WebhookScheduleModeInfo>({
    configured: false,
    provider: 'browser',
    maxDelayDays: 7,
  });
  const [cloudSyncingItemId, setCloudSyncingItemId] = useState<string | null>(null);
  const [polishingCaptionId, setPolishingCaptionId] = useState<string | null>(null);
  const [previousBodyBackupById, setPreviousBodyBackupById] = useState<Record<string, string>>({});
  const [bulkPosterProgress, setBulkPosterProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [localDraftsById, setLocalDraftsById] = useState<
    Record<string, LocalVisualDraftEntry>
  >({});
  const editorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    const refreshLocalDrafts = () => {
      void loadAllLocalVisualDrafts().then((entries) => {
        if (active) setLocalDraftsById(entries);
      });
    };
    refreshLocalDrafts();
    const unsub = subscribeLocalVisualDraftChanges(refreshLocalDrafts);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const refreshMode = () => {
      void fetchWebhookScheduleMode().then((info) => {
        if (active) setCloudScheduleMode(info);
      });
    };
    refreshMode();
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        refreshMode();
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  async function handlePolishInstagramCaption(target: ContentQueueItem) {
    if (polishingCaptionId || !target.body.trim()) return;
    setPolishingCaptionId(target.id);
    try {
      const normalizedItemBrand = target.brandName.trim().toLowerCase();
      const targetBrand =
        brands.find((b) => b.brandName.trim().toLowerCase() === normalizedItemBrand) ||
        activeBrand;
      const isCarousel = Boolean(
        (target.carouselImageUrls && target.carouselImageUrls.length > 1) ||
          /carousel|slide\s*1|slide\s*2/i.test(`${target.contentType} ${target.body}`)
      );
      const res = await requestInstagramCaptionPolish({
        brand: targetBrand,
        title: target.title,
        channel: target.channel,
        currentBody: target.body,
        isCarousel,
        language: targetBrand.defaultLanguage,
      });
      const polished = res.data?.caption?.trim();
      if (!polished) {
        onNotify('Gagal menghasilkan caption baru. Coba klik ulang sebentar lagi.');
        return;
      }
      setPreviousBodyBackupById((prev) => ({ ...prev, [target.id]: target.body }));
      onUpdateItem({
        ...target,
        body: polished,
        updatedAt: new Date().toISOString(),
      });
      onNotify(
        `Caption IG dirapikan sesuai Brand Brain "${targetBrand.brandName}" (${getBrandModeLabel(resolveBrandMode(targetBrand))}) + sinyal pertumbuhan akun.`
      );
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Gagal merapikan naskah menjadi caption Instagram.'
      );
    } finally {
      setPolishingCaptionId(null);
    }
  }

  function handleUndoPolishedCaption(target: ContentQueueItem) {
    const prevBody = previousBodyBackupById[target.id];
    if (prevBody === undefined) return;
    onUpdateItem({
      ...target,
      body: prevBody,
      updatedAt: new Date().toISOString(),
    });
    setPreviousBodyBackupById((prev) => {
      const next = { ...prev };
      delete next[target.id];
      return next;
    });
    onNotify('Naskah dikembalikan ke versi sebelumnya.');
  }

  function resolveWebhookTargetForBrand(brandId: string | undefined, fallbackBrandName: string) {
    const matchedBrand =
      (brandId ? brands.find((b) => b.id === brandId) : undefined) ??
      brands.find((b) => b.brandName.toLowerCase() === fallbackBrandName.toLowerCase());
    const override = matchedBrand ? webhookProfiles.byBrand[matchedBrand.id] : undefined;
    const isDedicated = override?.mode === 'dedicated';
    const effective = isDedicated ? override : webhookProfiles.shared;
    const scopeKey = isDedicated && matchedBrand ? matchedBrand.id : '__shared__';

    return {
      brandName: matchedBrand?.brandName || fallbackBrandName || activeBrand.brandName,
      accountTag: override?.accountTag?.trim() || '',
      provider: effective.provider,
      url: effective.url.trim(),
      authHeader: effective.authHeader,
      authToken: authTokensByScope[scopeKey] || undefined,
      isDedicated,
    };
  }

  const activeBrandWebhook = resolveWebhookTargetForBrand(activeBrand.id, activeBrand.brandName);

  const allReadyForWebhookItems = useMemo(
    () => items.filter((item) => item.status === 'Approved' || item.status === 'Scheduled'),
    [items]
  );

  const activeBrandReadyItems = useMemo(
    () =>
      allReadyForWebhookItems.filter(
        (item) => item.brandName.toLowerCase() === activeBrand.brandName.toLowerCase()
      ),
    [allReadyForWebhookItems, activeBrand.brandName]
  );

  function appendWebhookLog(entry: WebhookDispatchLog) {
    onAppendWebhookLog(entry);
  }

  async function dispatchToWebhook(
    targetItems: ContentQueueItem[],
    options: { isTest?: boolean; targetBrandId?: string; targetBrandName?: string } = {}
  ): Promise<boolean> {
    const isTest = Boolean(options.isTest);
    const resolved = resolveWebhookTargetForBrand(
      options.targetBrandId,
      options.targetBrandName || targetItems[0]?.brandName || activeBrand.brandName
    );

    if (!resolved.url) {
      setSubTab('webhook');
      onNotify(
        `Masukkan URL Webhook HTTPS untuk "${resolved.brandName}" terlebih dahulu di tab Webhook Auto-Publish.`
      );
      return false;
    }

    try {
      const res = await requestWebhookPublish({
        webhookUrl: resolved.url,
        provider: resolved.provider,
        authHeader: resolved.authHeader,
        authToken: resolved.authToken,
        brandName: resolved.brandName,
        accountTag: resolved.accountTag || undefined,
        items: targetItems,
        isTest,
      });

      appendWebhookLog({
        id: `wh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sentAt: res.data.sentAt,
        brandName: resolved.brandName,
        provider: resolved.provider,
        urlHost: res.data.urlHost,
        itemCount: res.data.itemCount,
        isTest,
        ok: true,
        statusCode: res.data.statusCode,
        message: res.data.responsePreview || 'Terkirim sukses',
      });

      if (!isTest && targetItems.length > 0) {
        const publishedTimestamp = res.data.sentAt || new Date().toISOString();
        targetItems.forEach((sentItem) => {
          if (sentItem.cloudScheduleMessageId) {
            void requestCancelCloudWebhookSchedule(sentItem.cloudScheduleMessageId).catch(
              () => undefined
            );
          }
          onUpdateItem({
            ...sentItem,
            status: 'Published',
            autoPublishEnabled: false,
            autoPublishError: undefined,
            cloudScheduleMessageId: undefined,
            cloudScheduleAtIso: undefined,
            publishedAt: sentItem.publishedAt || publishedTimestamp,
            updatedAt: publishedTimestamp,
          });
        });
      }

      const missingMediaIgCount = !isTest
        ? targetItems.filter((it) => {
            const isIg = /\binstagram\b|^ig\b/i.test(it.channel || '');
            const hasVisual = Boolean(
              it.imageUrl?.trim() ||
                it.videoUrl?.trim() ||
                (Array.isArray(it.carouselImageUrls) && it.carouselImageUrls.length > 0)
            );
            return isIg && !hasVisual;
          }).length
        : 0;

      onNotify(
        isTest
          ? targetItems.length > 0
            ? `Tes Struktur Reels & TikTok (${resolved.brandName}) terkirim ke ${res.data.urlHost} (HTTP ${res.data.statusCode})! Semua field video, Reels, TikTok, Tag & Collab kini siap dipetakan di Make.com.`
            : `Tes Ping (${resolved.brandName}) ke ${res.data.urlHost} berhasil (HTTP ${res.data.statusCode}).`
          : missingMediaIgCount > 0
            ? `${res.data.itemCount} konten [${resolved.brandName}] terkirim ke Webhook, namun ${missingMediaIgCount} konten Instagram belum memiliki foto/video — buat poster di Visual Studio dulu agar lolos filter Make.com.`
            : `${res.data.itemCount} konten [${resolved.brandName}] terkirim ke Webhook (${res.data.urlHost}) & otomatis ditandai Published.`
      );
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mengirim ke Webhook.';
      let urlHost = resolved.url;
      try {
        urlHost = new URL(urlHost).hostname;
      } catch {
        // keep raw text fallback
      }
      appendWebhookLog({
        id: `wh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sentAt: new Date().toISOString(),
        brandName: resolved.brandName,
        provider: resolved.provider,
        urlHost,
        itemCount: targetItems.length,
        isTest,
        ok: false,
        statusCode: 0,
        message,
      });
      onNotify(`Webhook [${resolved.brandName}] gagal: ${message}`);
      return false;
    }
  }

  async function syncItemToCloud(
    candidate: ContentQueueItem,
    previousMessageId?: string,
    silent = false
  ) {
    if (!cloudScheduleMode.configured) return;
    const resolved = resolveWebhookTargetForBrand(undefined, candidate.brandName);
    const isIg = candidate.channel.toLowerCase().includes('instagram');
    const hasVisual = Boolean(
      candidate.imageUrl?.trim() ||
        candidate.videoUrl?.trim() ||
        (Array.isArray(candidate.carouselImageUrls) && candidate.carouselImageUrls.length > 0)
    );
    const info = buildScheduledWibInfo(candidate.scheduledFor, candidate.scheduledTime);
    const maxWindowMs = (cloudScheduleMode.maxDelayDays || 7) * 86_400_000;
    const nowTime = Date.now();

    const cannotUseCloud =
      !resolved.url ||
      (resolved.authHeader !== 'none' && !resolved.authToken) ||
      (isIg && !hasVisual) ||
      !info ||
      info.ms <= nowTime + 30_000 ||
      info.ms > nowTime + maxWindowMs;

    if (cannotUseCloud) {
      if (previousMessageId) {
        void requestCancelCloudWebhookSchedule(previousMessageId).catch(() => undefined);
        onUpdateItem({
          ...candidate,
          cloudScheduleMessageId: undefined,
          cloudScheduleAtIso: undefined,
          updatedAt: new Date().toISOString(),
        });
      }
      if (!silent) {
        if (!resolved.url) {
          onNotify(
            `Auto-Publish aktif, namun URL Webhook untuk "${resolved.brandName}" belum diatur. Atur di tab Webhook agar bisa tayang otomatis.`
          );
        } else if (isIg && !hasVisual) {
          onNotify(
            'Auto-Publish aktif — lampirkan visual/poster Instagram terlebih dahulu agar jadwal Cloud 24/7 bisa dikunci.'
          );
        } else if (!info || info.ms <= nowTime + 30_000) {
          onNotify(
            'Jadwal tayang berada di masa lalu/terlalu dekat — pilih tanggal & jam mendatang agar jadwal Cloud 24/7 bisa aktif.'
          );
        } else if (info.ms > nowTime + maxWindowMs) {
          onNotify(
            `Auto-Publish aktif untuk ${formatShortScheduledWib(candidate.scheduledFor, candidate.scheduledTime)} (mode browser; Cloud 24/7 berlaku untuk jadwal hingga H+${cloudScheduleMode.maxDelayDays || 7}).`
          );
        }
      }
      return;
    }

    setCloudSyncingItemId(candidate.id);
    try {
      const res = await requestCloudWebhookSchedule({
        webhookUrl: resolved.url,
        provider: resolved.provider,
        authHeader: resolved.authHeader,
        authToken: resolved.authToken,
        brandName: resolved.brandName,
        accountTag: resolved.accountTag || undefined,
        items: [candidate],
        scheduledAtIso: info.isoWib,
        previousMessageId: previousMessageId || undefined,
      });
      onUpdateItem({
        ...candidate,
        cloudScheduleMessageId: res.data.messageId,
        cloudScheduleAtIso: res.data.scheduledAtIso,
        autoPublishError: undefined,
        updatedAt: new Date().toISOString(),
      });
      if (!silent) {
        onNotify(
          `Cloud Auto-Publish 24/7 aktif untuk ${formatShortScheduledWib(candidate.scheduledFor, candidate.scheduledTime)} — perangkat boleh ditutup!`
        );
      }
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Gagal menyinkronkan ke Cloud 24/7.';
      onUpdateItem({
        ...candidate,
        cloudScheduleMessageId: undefined,
        cloudScheduleAtIso: undefined,
        autoPublishError: errMsg.slice(0, 300),
        updatedAt: new Date().toISOString(),
      });
      if (!silent) {
        onNotify(errMsg);
      }
    } finally {
      setCloudSyncingItemId((curr) => (curr === candidate.id ? null : curr));
    }
  }

  function handleRowStatusChange(item: ContentQueueItem, nextStatus: QueueStatus) {
    const now = new Date().toISOString();
    const prevMessageId = item.cloudScheduleMessageId;
    if (nextStatus === 'Published' && prevMessageId) {
      void requestCancelCloudWebhookSchedule(prevMessageId).catch(() => undefined);
    }
    onUpdateItem({
      ...item,
      status: nextStatus,
      publishedAt: nextStatus === 'Published' ? item.publishedAt || now : undefined,
      autoPublishEnabled: nextStatus === 'Published' ? false : item.autoPublishEnabled,
      cloudScheduleMessageId: nextStatus === 'Published' ? undefined : item.cloudScheduleMessageId,
      cloudScheduleAtIso: nextStatus === 'Published' ? undefined : item.cloudScheduleAtIso,
      updatedAt: now,
    });
  }

  function handleRowScheduleChange(item: ContentQueueItem, rawVal: string) {
    const nextTime =
      extractScheduledTimeFromString(rawVal) || item.scheduledTime || '09:00';
    const nextItem: ContentQueueItem = {
      ...item,
      scheduledFor: rawVal,
      scheduledTime: nextTime,
      autoPublishError: undefined,
      status: rawVal && item.status !== 'Published' ? 'Scheduled' : item.status,
      updatedAt: new Date().toISOString(),
    };
    onUpdateItem(nextItem);
    if (nextItem.autoPublishEnabled && nextItem.status !== 'Published' && cloudScheduleMode.configured) {
      void syncItemToCloud(nextItem, item.cloudScheduleMessageId, false);
    }
  }

  function handleRowToggleAutoPublish(item: ContentQueueItem, forceEnable?: boolean) {
    const nextArmed = forceEnable !== undefined ? forceEnable : !item.autoPublishEnabled;
    const prevMessageId = item.cloudScheduleMessageId;
    const nextDate = extractScheduledYmd(item.scheduledFor) || getOffsetYmd(1);
    const nextTime = normalizeScheduledTime(
      item.scheduledTime || extractScheduledTimeFromString(item.scheduledFor) || '09:00'
    );
    const nextStatus: QueueStatus =
      nextArmed &&
      (item.status === 'Draft' ||
        item.status === 'In Production' ||
        item.status === 'Published')
        ? 'Scheduled'
        : item.status;

    const nextItem: ContentQueueItem = {
      ...item,
      scheduledFor: item.scheduledFor || nextDate,
      scheduledTime: nextTime,
      status: nextStatus,
      publishedAt: nextStatus === 'Published' ? item.publishedAt : undefined,
      autoPublishEnabled: nextArmed,
      autoPublishError: undefined,
      cloudScheduleMessageId: nextArmed ? item.cloudScheduleMessageId : undefined,
      cloudScheduleAtIso: nextArmed ? item.cloudScheduleAtIso : undefined,
      updatedAt: new Date().toISOString(),
    };
    onUpdateItem(nextItem);

    if (!nextArmed) {
      if (prevMessageId) {
        setCloudSyncingItemId(nextItem.id);
        void requestCancelCloudWebhookSchedule(prevMessageId)
          .then(() => {
            onNotify('Auto-Publish & jadwal Cloud 24/7 dibatalkan.');
          })
          .catch(() => undefined)
          .finally(() => {
            setCloudSyncingItemId((curr) => (curr === nextItem.id ? null : curr));
          });
      } else {
        onNotify('Auto-Publish Terjadwal dimatikan.');
      }
      return;
    }

    if (cloudScheduleMode.configured) {
      void syncItemToCloud(nextItem, prevMessageId, false);
    } else {
      onNotify(
        `Auto-Publish Terjadwal aktif untuk ${formatShortScheduledWib(nextItem.scheduledFor, nextItem.scheduledTime)}.`
      );
    }
  }

  async function executeSendSingleWebhookNow(item: ContentQueueItem) {
    const resolved = resolveWebhookTargetForBrand(undefined, item.brandName);
    if (!resolved.url) {
      setSubTab('webhook');
      onNotify(
        `Atur URL Webhook HTTPS untuk "${item.brandName}" terlebih dahulu di tab Webhook Auto-Publish.`
      );
      return;
    }
    setSendingWebhookId(item.id);
    try {
      await dispatchToWebhook([item], { targetBrandName: item.brandName });
    } finally {
      setSendingWebhookId(null);
    }
  }

  async function handleSendSingleWebhook(item: ContentQueueItem) {
    const resolved = resolveWebhookTargetForBrand(undefined, item.brandName);
    if (!resolved.url) {
      setSubTab('webhook');
      onNotify(
        `Atur URL Webhook HTTPS untuk "${item.brandName}" terlebih dahulu di tab Webhook Auto-Publish.`
      );
      return;
    }
    const scheduleInfo = buildScheduledWibInfo(item.scheduledFor, item.scheduledTime);
    const isFutureScheduled = Boolean(scheduleInfo && scheduleInfo.ms > Date.now() + 60_000);
    if (isFutureScheduled || item.status === 'Published') {
      setPendingImmediateSendItem(item);
      return;
    }
    await executeSendSingleWebhookNow(item);
  }

  async function handleSendTestPing() {
    setIsSendingWebhookBatch(true);
    try {
      await dispatchToWebhook([], {
        isTest: true,
        targetBrandId: activeBrand.id,
        targetBrandName: activeBrand.brandName,
      });
    } finally {
      setIsSendingWebhookBatch(false);
    }
  }

  async function handleSendReelsStructureTest() {
    setIsSendingWebhookBatch(true);
    try {
      const nowIso = new Date().toISOString();
      const sampleDate = getOffsetYmd(1);
      const sampleVideoItem: ContentQueueItem = {
        id: `test_reels_${Date.now()}`,
        brandName: activeBrand.brandName,
        title: `[TES STRUKTUR] Video Reels & TikTok — ${activeBrand.brandName}`,
        agentSource: 'copywriter',
        channel: 'Instagram',
        contentType: 'Reels / TikTok Video',
        status: 'Scheduled',
        scheduledFor: sampleDate,
        scheduledTime: '19:30',
        autoPublishEnabled: true,
        mediaType: 'video',
        videoUrl: 'https://sample.public.blob.vercel-storage.com/marketeam-video/sample-reels-9x16.mp4',
        imageUrl: 'https://sample.public.blob.vercel-storage.com/marketeam-media/sample-cover-9x16.jpg',
        carouselImageUrls: [
          'https://sample.public.blob.vercel-storage.com/marketeam-media/sample-slide-1.jpg',
          'https://sample.public.blob.vercel-storage.com/marketeam-media/sample-slide-2.jpg',
        ],
        imageAspectRatio: '9:16',
        videoDurationSec: 32,
        publishTargets: ['instagram_reels', 'tiktok'],
        leadCtaKeyword: 'INFO',
        body: `[CONTOH CAPTION REELS] Hook 3 detik pertama untuk menarik perhatian audiens ${activeBrand.brandName}.\n\nMau info lengkapnya? Komen "INFO" di bawah ya!`,
        tiktokCaption: `[CONTOH CAPTION TIKTOK] Versi singkat & padat untuk TikTok ${activeBrand.brandName}. Komen "INFO" nanti langsung masuk DM! #reels #tiktok`,
        instagramUserTags: [{ username: 'contoh_tag_akun', x: 0.5, y: 0.5 }],
        instagramCollaborators: ['contoh_kolaborator'],
        metadataSummary: 'Sample Struktur Webhook Reels & TikTok (isTest: true)',
        revisionCount: 0,
        updatedAt: nowIso,
      };
      await dispatchToWebhook([sampleVideoItem], {
        isTest: true,
        targetBrandId: activeBrand.id,
        targetBrandName: activeBrand.brandName,
      });
    } finally {
      setIsSendingWebhookBatch(false);
    }
  }

  async function handleSendActiveBrandReady() {
    if (activeBrandReadyItems.length === 0) return;
    setIsSendingWebhookBatch(true);
    try {
      await dispatchToWebhook(activeBrandReadyItems, {
        targetBrandId: activeBrand.id,
        targetBrandName: activeBrand.brandName,
      });
    } finally {
      setIsSendingWebhookBatch(false);
    }
  }

  async function handleSendAllClientsAutoRoute() {
    if (allReadyForWebhookItems.length === 0) return;
    setIsSendingWebhookBatch(true);
    try {
      const grouped = new Map<string, ContentQueueItem[]>();
      for (const item of allReadyForWebhookItems) {
        const key = item.brandName.trim() || activeBrand.brandName;
        const list = grouped.get(key) ?? [];
        list.push(item);
        grouped.set(key, list);
      }

      let successClients = 0;
      for (const [bName, groupItems] of grouped.entries()) {
        const ok = await dispatchToWebhook(groupItems, { targetBrandName: bName });
        if (ok) successClients += 1;
      }

      if (grouped.size > 1) {
        onNotify(
          `Auto-route selesai: ${successClients} dari ${grouped.size} klien berhasil dikirim ke Webhook masing-masing.`
        );
      }
    } finally {
      setIsSendingWebhookBatch(false);
    }
  }

  const channels = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => set.add(item.channel));
    return ['All', ...Array.from(set)];
  }, [items]);

  const channelCounts = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((item) => {
      map[item.channel] = (map[item.channel] ?? 0) + 1;
    });
    return map;
  }, [items]);

  const hasActiveTableFilter =
    statusFilter !== 'All' ||
    channelFilter !== 'All' ||
    brandFilter !== 'All' ||
    dateHorizon !== 'all' ||
    scheduleSort !== 'updated-desc' ||
    searchQuery.trim().length > 0;

  function handleResetTableFilters() {
    setStatusFilter('All');
    setChannelFilter('All');
    setBrandFilter('All');
    setDateHorizon('all');
    setScheduleSort('updated-desc');
    setSearchQuery('');
  }

  const ARCHIVED_BRAND_FILTER = '__ARCHIVED_BRANDS__';

  const normalizeBrandMatchKey = (raw: string): string =>
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

  const activeBrandLookup = useMemo(() => {
    const exactLower = new Map<string, string>();
    const normalizedKey = new Map<string, string>();
    for (const b of brands) {
      const cleanName = b.brandName.trim();
      if (!cleanName) continue;
      exactLower.set(cleanName.toLowerCase(), cleanName);
      const norm = normalizeBrandMatchKey(cleanName);
      if (norm && !normalizedKey.has(norm)) {
        normalizedKey.set(norm, cleanName);
      }
    }
    return { exactLower, normalizedKey };
  }, [brands]);

  const resolveCanonicalActiveBrandName = (rawName: string): string | null => {
    const clean = (rawName || '').trim();
    if (!clean) return null;
    const exact = activeBrandLookup.exactLower.get(clean.toLowerCase());
    if (exact) return exact;
    const norm = normalizeBrandMatchKey(clean);
    if (norm) {
      const matched = activeBrandLookup.normalizedKey.get(norm);
      if (matched) return matched;
    }
    return null;
  };

  const archivedBrandSummary = useMemo(() => {
    const names = new Set<string>();
    let count = 0;
    for (const item of items) {
      if (resolveCanonicalActiveBrandName(item.brandName) === null) {
        count += 1;
        const clean = item.brandName.trim();
        if (clean) names.add(clean);
      }
    }
    return { count, names: Array.from(names) };
  }, [items, activeBrandLookup]);

  const queueBrandOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: Array<{ value: string; label: string }> = [
      { value: 'All', label: 'Semua Klien' },
    ];
    for (const b of brands) {
      const clean = b.brandName.trim();
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      options.push({ value: clean, label: clean });
    }
    if (archivedBrandSummary.count > 0) {
      options.push({
        value: ARCHIVED_BRAND_FILTER,
        label: `Arsip / Brand Dihapus (${archivedBrandSummary.count})`,
      });
    }
    return options;
  }, [brands, archivedBrandSummary.count]);

  useEffect(() => {
    if (brandFilter === ARCHIVED_BRAND_FILTER && archivedBrandSummary.count === 0) {
      setBrandFilter('All');
    } else if (
      brandFilter !== 'All' &&
      brandFilter !== ARCHIVED_BRAND_FILTER &&
      !brands.some((b) => b.brandName.trim() === brandFilter)
    ) {
      setBrandFilter('All');
    }
  }, [brandFilter, archivedBrandSummary.count, brands]);

  const todayYmd = getTodayYmd();
  const weekEndYmd = getOffsetYmd(7);

  const autoArchiveReferenceNowMs = autoPublishScheduler.lastCheckedAt || Date.now();

  const archivedIdSet = useMemo(() => {
    const set = new Set<string>();
    if (autoArchiveDays <= 0) return set;
    for (const item of items) {
      if (isItemAutoArchived(item, autoArchiveDays, autoArchiveReferenceNowMs)) {
        set.add(item.id);
      }
    }
    return set;
  }, [items, autoArchiveDays, autoArchiveReferenceNowMs]);

  const baseFilteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const isArchived = archivedIdSet.has(item.id);
      if (statusFilter === 'Archived') {
        if (!isArchived) return false;
      } else if (statusFilter === 'All') {
        if (isArchived) return false;
      } else if (statusFilter === 'PendingProduction') {
        if (item.status !== 'Draft' && item.status !== 'In Production') return false;
      } else if (statusFilter === 'Published') {
        if (item.status !== 'Published' || isArchived) return false;
      } else if (item.status !== statusFilter) {
        return false;
      }
      if (channelFilter !== 'All' && item.channel !== channelFilter) return false;
      if (brandFilter === ARCHIVED_BRAND_FILTER) {
        if (resolveCanonicalActiveBrandName(item.brandName) !== null) return false;
      } else if (brandFilter !== 'All') {
        if (resolveCanonicalActiveBrandName(item.brandName) !== brandFilter) return false;
      }
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.body.toLowerCase().includes(q) &&
        !item.brandName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, statusFilter, channelFilter, brandFilter, searchQuery, activeBrandLookup, archivedIdSet]);

  const calendarItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (channelFilter !== 'All' && item.channel !== channelFilter) return false;
      if (brandFilter === ARCHIVED_BRAND_FILTER) {
        if (resolveCanonicalActiveBrandName(item.brandName) !== null) return false;
      } else if (brandFilter !== 'All') {
        if (resolveCanonicalActiveBrandName(item.brandName) !== brandFilter) return false;
      }
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.body.toLowerCase().includes(q) &&
        !item.brandName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, channelFilter, brandFilter, searchQuery, activeBrandLookup]);

  const horizonCounts = useMemo(() => {
    let todayCount = 0;
    let weekCount = 0;
    let unscheduledCount = 0;
    for (const item of baseFilteredItems) {
      const ymd = extractScheduledYmd(item.scheduledFor);
      if (!ymd) {
        unscheduledCount += 1;
      } else {
        if (ymd === todayYmd) todayCount += 1;
        if (ymd >= todayYmd && ymd <= weekEndYmd) weekCount += 1;
      }
    }
    return {
      all: baseFilteredItems.length,
      today: todayCount,
      week: weekCount,
      unscheduled: unscheduledCount,
    };
  }, [baseFilteredItems, todayYmd, weekEndYmd]);

  const filteredItems = useMemo(() => {
    const horizonFiltered =
      dateHorizon === 'all'
        ? baseFilteredItems
        : baseFilteredItems.filter((item) => {
            const ymd = extractScheduledYmd(item.scheduledFor);
            if (dateHorizon === 'unscheduled') return !ymd;
            if (!ymd) return false;
            if (dateHorizon === 'today') return ymd === todayYmd;
            return ymd >= todayYmd && ymd <= weekEndYmd;
          });

    if (scheduleSort === 'updated-desc') {
      return horizonFiltered;
    }

    const direction = scheduleSort === 'schedule-asc' ? 1 : -1;
    return [...horizonFiltered].sort((a, b) => {
      const keyA = getItemScheduleSortKey(a);
      const keyB = getItemScheduleSortKey(b);
      if (keyA && !keyB) return -1;
      if (!keyA && keyB) return 1;
      if (keyA && keyB && keyA !== keyB) {
        return keyA.localeCompare(keyB) * direction;
      }
      const updA = Date.parse(a.updatedAt || '') || 0;
      const updB = Date.parse(b.updatedAt || '') || 0;
      return updB - updA;
    });
  }, [baseFilteredItems, dateHorizon, scheduleSort, todayYmd, weekEndYmd]);

  const QUEUE_PAGE_SIZE = 30;
  const [visibleLimit, setVisibleLimit] = useState<number>(QUEUE_PAGE_SIZE);

  useEffect(() => {
    setVisibleLimit(QUEUE_PAGE_SIZE);
  }, [channelFilter, statusFilter, brandFilter, dateHorizon, scheduleSort, searchQuery]);

  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleLimit),
    [filteredItems, visibleLimit]
  );
  const remainingCount = Math.max(0, filteredItems.length - visibleItems.length);

  const counts = useMemo((): Record<StatusFilterOption, number> => {
    const draft = items.filter((i) => i.status === 'Draft').length;
    const inProd = items.filter((i) => i.status === 'In Production').length;
    const archivedCount = archivedIdSet.size;
    const activePublishedCount = items.filter(
      (i) => i.status === 'Published' && !archivedIdSet.has(i.id)
    ).length;
    return {
      All: Math.max(0, items.length - archivedCount),
      PendingProduction: draft + inProd,
      Draft: draft,
      'In Production': inProd,
      Approved: items.filter((i) => i.status === 'Approved').length,
      Scheduled: items.filter((i) => i.status === 'Scheduled').length,
      Published: activePublishedCount,
      Archived: archivedCount,
    };
  }, [items, archivedIdSet]);

  const selectedItem = items.find((i) => i.id === selectedId) ?? null;
  const selectedItemBrand = selectedItem
    ? brands.find(
        (b) => b.brandName.trim().toLowerCase() === selectedItem.brandName.trim().toLowerCase()
      ) ??
      brands.find((b) => {
        const a = b.brandName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        const c = selectedItem.brandName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        return a.length >= 3 && a === c;
      }) ??
      activeBrand
    : activeBrand;
  const selectedGuardrail = selectedItem ? guardrailResults[selectedItem.id] : undefined;

  function statusTextClass(status: QueueStatus): string {
    if (status === 'Published') return 'text-[#1A7A62] font-bold bg-[#E6F4F0]/60';
    if (status === 'Scheduled') return 'text-[#162A47] font-bold';
    if (status === 'Approved') return 'text-[#0F766E] font-bold';
    if (status === 'In Production') return 'text-[#B45309] font-bold';
    return 'text-[#D26D14] font-bold';
  }

  function handleTogglePublished(item: ContentQueueItem) {
    const now = new Date().toISOString();
    if (item.status === 'Published') {
      const revertStatus: QueueStatus = item.scheduledFor ? 'Scheduled' : 'Approved';
      onUpdateItem({
        ...item,
        status: revertStatus,
        publishedAt: undefined,
        updatedAt: now,
      });
      onNotify(`Status "${item.title}" dikembalikan ke ${revertStatus}.`);
      return;
    }
    if (item.cloudScheduleMessageId) {
      void requestCancelCloudWebhookSchedule(item.cloudScheduleMessageId).catch(() => undefined);
    }
    onUpdateItem({
      ...item,
      status: 'Published',
      autoPublishEnabled: false,
      cloudScheduleMessageId: undefined,
      cloudScheduleAtIso: undefined,
      publishedAt: now,
      updatedAt: now,
    });
    onNotify(`"${item.title}" ditandai Sudah Tayang (Published).`);
  }

  function verdictStyle(verdict: string): string {
    const v = verdict.toLowerCase();
    if (v.includes('pass')) return 'text-[#1A7A62] font-bold';
    if (v.includes('fail')) return 'text-[#DF5B42] font-bold';
    return 'text-[#D26D14] font-bold';
  }

  async function handleRunGuardrail(item: ContentQueueItem) {
    setSelectedId(item.id);
    setCheckingGuardrailId(item.id);
    setGuardrailError(null);
    try {
      const targetBrand =
        brands.find((b) => b.brandName.toLowerCase() === item.brandName.toLowerCase()) ??
        activeBrand;
      const res = await requestGuardrailAudit({
        brand: targetBrand,
        title: item.title,
        channel: item.channel,
        body: item.body,
        language: targetBrand.defaultLanguage,
      });
      setGuardrailResults((prev) => ({ ...prev, [item.id]: res.data }));
      onNotify(`Audit Guardrail selesai: ${res.data.verdict}.`);
    } catch (err) {
      setGuardrailError(err instanceof Error ? err.message : 'Gagal menjalankan audit guardrail.');
    } finally {
      setCheckingGuardrailId(null);
    }
  }

  function handleApplySafeRewrite(item: ContentQueueItem, safeRewrite: string) {
    onUpdateItem({
      ...item,
      body: safeRewrite,
      revisionCount: item.revisionCount + 1,
      updatedAt: new Date().toISOString(),
    });
    setGuardrailResults((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    onNotify('Versi aman hasil Guardrail diterapkan ke konten.');
  }

  function openItemEditor(itemId: string, focusVisual = false) {
    setSelectedId(itemId);
    window.setTimeout(() => {
      if (focusVisual) {
        const visualEl = document.getElementById('queue-visual-studio');
        if (visualEl) {
          visualEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }

  async function handleBulkGeneratePosters(targetItems: ContentQueueItem[]) {
    if (targetItems.length === 0 || bulkPosterProgress) return;
    const total = targetItems.length;
    setBulkPosterProgress({ done: 0, total });
    let doneCount = 0;
    let successCount = 0;
    const concurrency = 3;

    try {
      for (let start = 0; start < total; start += concurrency) {
        const slice = targetItems.slice(start, start + concurrency);
        await Promise.all(
          slice.map(async (item) => {
            const targetBrand =
              brands.find((b) => b.brandName.toLowerCase() === item.brandName.toLowerCase()) ??
              activeBrand;
            try {
              const { generateAndUploadAutoPoster } = await import('../lib/posterRenderer');
              const { imageUrl, aspectRatio } = await generateAndUploadAutoPoster(
                item,
                targetBrand
              );
              onUpdateItem({
                ...item,
                imageUrl,
                imageAspectRatio: aspectRatio,
                updatedAt: new Date().toISOString(),
              });
              successCount += 1;
            } catch {
              // continue remaining items cleanly
            } finally {
              doneCount += 1;
              setBulkPosterProgress({ done: doneCount, total });
            }
          })
        );
      }
      onNotify(
        `${successCount} dari ${total} poster otomatis (.JPEG) selesai dibuat & terlampir di Content Queue!`
      );
    } finally {
      setBulkPosterProgress(null);
    }
  }

  function handleDuplicateItem(item: ContentQueueItem) {
    if (!canEdit) return;
    const now = new Date().toISOString();
    const copy: ContentQueueItem = {
      ...item,
      id: `q_dup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: `${item.title} (Salinan)`,
      status: 'Draft',
      autoPublishEnabled: false,
      autoPublishError: undefined,
      autoPublishLockId: undefined,
      autoPublishLockedUntil: undefined,
      publishedAt: undefined,
      publishedUrl: undefined,
      approvalState: 'none',
      reviewNotes: undefined,
      reviewedBy: undefined,
      reviewedAt: undefined,
      revisionCount: 0,
      updatedAt: now,
    };
    onAddItem(copy);
    openItemEditor(copy.id, false);
    onNotify(`Salinan "${item.title}" berhasil dibuat sebagai Draft.`);
  }

  function buildWhatsAppReviewText(targetItems: ContentQueueItem[]): string {
    const header =
      targetItems.length === 1
        ? `*Review Konten — ${targetItems[0].brandName}*`
        : `*Paket Review Konten (${targetItems.length} Slot) — ${targetItems[0]?.brandName || activeBrand.brandName}*`;

    const blocks = targetItems.map((it, idx) => {
      const lines = [
        `${targetItems.length > 1 ? `${idx + 1}. ` : ''}*${it.title}*`,
        `Kanal: ${it.channel} (${it.contentType})`,
        `Jadwal: ${it.scheduledFor ? `${it.scheduledFor}${it.scheduledTime ? ` (${it.scheduledTime} WIB)` : ''}` : 'Belum dijadwalkan'}`,
      ];
      if (it.videoUrl) lines.push(`Link Video: ${it.videoUrl}`);
      if (it.imageUrl) lines.push(`Link Visual/Cover: ${it.imageUrl}`);
      const snippet = it.body.trim().slice(0, targetItems.length > 3 ? 280 : 1200);
      if (snippet) {
        lines.push(`Caption:\n${snippet}${it.body.trim().length > snippet.length ? '...' : ''}`);
      }
      return lines.join('\n');
    });

    return `${header}\n\n${blocks.join('\n\n──────────\n\n')}\n\nMohon balas *ACC* jika sudah sesuai, atau tulis nomor & catatan revisinya ya.`;
  }

  function copyTextToClipboard(text: string): Promise<boolean> {
    if (navigator.clipboard?.writeText) {
      return navigator.clipboard
        .writeText(text)
        .then(() => true)
        .catch(() => {
          try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok;
          } catch {
            return false;
          }
        });
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Promise.resolve(ok);
    } catch {
      return Promise.resolve(false);
    }
  }

  async function handleCopyCaption(targetItem: ContentQueueItem) {
    const caption = targetItem.body.trim();
    if (!caption) return;
    const ok = await copyTextToClipboard(targetItem.body);
    if (ok) {
      setCopiedId(targetItem.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === targetItem.id ? null : prev));
      }, 2000);
      onNotify('Caption berhasil disalin ke clipboard!');
    } else {
      onNotify('Gagal menyalin otomatis — silakan blok teks caption lalu salin manual.');
    }
  }

  function handleCopyWhatsAppReview(targetItems: ContentQueueItem[]) {
    if (targetItems.length === 0) return;
    const text = buildWhatsAppReviewText(targetItems);
    void copyTextToClipboard(text);
    onNotify(
      targetItems.length === 1
        ? 'Paket review WhatsApp disalin ke clipboard!'
        : `Paket review WhatsApp untuk ${targetItems.length} konten disalin ke clipboard!`
    );
  }

  function handleRescheduleItem(item: ContentQueueItem, newDateYmd: string) {
    if (!canEdit) return;
    const timeMatch = item.scheduledFor?.match(/T(\d{2}:\d{2})/);
    const timePart = timeMatch ? timeMatch[1] : '10:00';
    const nextScheduledFor = `${newDateYmd}T${timePart}`;
    onUpdateItem({
      ...item,
      scheduledFor: nextScheduledFor,
      updatedAt: new Date().toISOString(),
    });
    onNotify(`Jadwal "${item.title}" dipindahkan ke ${newDateYmd} pukul ${timePart}.`);
  }

  function handleAddManualItem(prefillDateYmd?: string) {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const datePart =
      prefillDateYmd || `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const scheduledFor = `${datePart}T10:00`;

    const targetBrandName =
      brandFilter !== 'All' && brandFilter !== ARCHIVED_BRAND_FILTER
        ? brandFilter
        : activeBrand.brandName;
    const newItem: ContentQueueItem = {
      id: `q_${Date.now()}`,
      brandName: targetBrandName,
      title: `Draft Konten Baru — ${targetBrandName}`,
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Caption / Post',
      body: 'Tulis atau tempel naskah konten Anda di sini...',
      metadataSummary: 'Manual Entry · Instagram',
      status: 'Draft',
      scheduledFor,
      revisionCount: 0,
      updatedAt: now.toISOString(),
    };
    onAddItem(newItem);
    openItemEditor(newItem.id, false);
    onNotify(
      prefillDateYmd
        ? `Slot baru untuk ${targetBrandName} ditambahkan pada tanggal ${prefillDateYmd}.`
        : 'Entri konten baru ditambahkan ke queue.'
    );
  }

  return (
    <div className="w-full space-y-6">
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-3.5 py-4 sm:px-6 sm:py-5 flex flex-col gap-3.5 sm:gap-4">
          <div className="w-full">
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white leading-snug">
              24/7 Content Queue, Kalender 30 Hari &amp; Auto-Publish
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed max-w-4xl">
              Lacak status <strong>Draft → In Production → Approved → Scheduled → Published</strong>, susun <strong>Kalender 30 Hari AI</strong>, audit <strong>Guardrail</strong>, lalu ekspor atau kirim otomatis via <strong>Webhook</strong>.
            </p>
          </div>

          {/* Mobile Compact Action Grid + Collapsible Export */}
          <div className="sm:hidden space-y-2 w-full">
            <div className="grid grid-cols-2 gap-2">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('queue');
                    setNewsModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] border border-[#2DD4BF]/35 rounded-lg whitespace-nowrap shadow-xs"
                >
                  <Newspaper className="w-3.5 h-3.5 text-[#99F6E4] shrink-0" />
                  <span>Buat dari Berita</span>
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('queue');
                    setYoutubeModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] border border-[#FCA5A5]/35 rounded-lg whitespace-nowrap shadow-xs"
                >
                  <Youtube className="w-3.5 h-3.5 text-[#FECACA] shrink-0" />
                  <span>Buat dari YouTube</span>
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('queue');
                    setQuickStoryModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] border border-[#C4B5FD]/35 rounded-lg whitespace-nowrap shadow-xs col-span-2"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#DDD6FE] shrink-0" />
                  <span>Story Harian AI (9:16)</span>
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('queue');
                    setBusinessMachineImportOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#162A47] border border-[#93C5FD]/35 rounded-lg whitespace-nowrap shadow-xs col-span-2"
                >
                  <Briefcase className="w-3.5 h-3.5 text-[#FDBA74] shrink-0" />
                  <span>Impor Business Machine</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubTab('queue');
                  handleAddManualItem();
                }}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap col-span-2"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Entri Baru</span>
              </button>
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => setBriefModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-lg disabled:opacity-40 whitespace-nowrap"
              >
                <ClipboardList className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" />
                <span>Brief Produksi</span>
              </button>
              {isSuperAdmin && canEdit && cloudScheduleMode.configured && (
                <button
                  type="button"
                  onClick={() => setRecoveryModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#FEF3C7] bg-[#92400E] hover:bg-[#78350F] border border-[#F59E0B]/45 rounded-lg whitespace-nowrap col-span-2"
                >
                  <CloudDownload className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
                  <span>Pulihkan Jadwal Cloud</span>
                </button>
              )}
              {isSuperAdmin && canEdit && (
                <button
                  type="button"
                  onClick={() => setAgencyHubModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#4C1D95] hover:bg-[#3B0764] border border-[#C4B5FD]/40 rounded-lg whitespace-nowrap col-span-2"
                >
                  <Bot className="w-3.5 h-3.5 text-[#DDD6FE] shrink-0" />
                  <span>Agency Hub &amp; Hermes</span>
                </button>
              )}
              {canEdit && items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCleanupModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] border border-[#FCA5A5]/40 rounded-lg whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5 text-[#FECACA] shrink-0" />
                  <span>Rapikan / Hapus</span>
                </button>
              )}
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() => setMobileExportOpen((prev) => !prev)}
                aria-expanded={mobileExportOpen}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Ekspor Data</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    mobileExportOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {mobileExportOpen && filteredItems.length > 0 && (
              <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[#0F1F36] border border-[#2C4B78]">
                <button
                  type="button"
                  onClick={() => {
                    exportQueueToCsv(filteredItems);
                    setMobileExportOpen(false);
                    onNotify(`${filteredItems.length} item diekspor ke CSV.`);
                  }}
                  className="inline-flex items-center justify-center gap-1 h-8 px-2 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-md whitespace-nowrap"
                >
                  <Download className="w-3 h-3" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportQueueToMarkdown(filteredItems);
                    setMobileExportOpen(false);
                    onNotify(`${filteredItems.length} item diekspor ke Markdown.`);
                  }}
                  className="inline-flex items-center justify-center gap-1 h-8 px-2 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-md whitespace-nowrap"
                >
                  <Download className="w-3 h-3" />
                  <span>Markdown</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportJsonFile(filteredItems, 'content-queue.json');
                    setMobileExportOpen(false);
                    onNotify(`${filteredItems.length} item diekspor ke JSON.`);
                  }}
                  className="inline-flex items-center justify-center gap-1 h-8 px-2 text-xs font-semibold text-white bg-[#DF5B42] hover:bg-[#C94B33] rounded-md whitespace-nowrap"
                >
                  <Download className="w-3 h-3" />
                  <span>JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleExportObeeMotionJson();
                    setMobileExportOpen(false);
                  }}
                  className="inline-flex items-center justify-center gap-1 h-8 px-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] border border-[#2DD4BF]/35 rounded-md whitespace-nowrap"
                >
                  <Film className="w-3 h-3 text-[#99F6E4]" />
                  <span>Video Studio JSON</span>
                </button>
              </div>
            )}
          </div>

          {/* Desktop Action Toolbar */}
          <div className="hidden sm:flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('queue');
                    setNewsModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] border border-[#2DD4BF]/35 rounded-lg whitespace-nowrap shadow-xs"
                >
                  <Newspaper className="w-3.5 h-3.5 text-[#99F6E4]" />
                  <span>Buat dari Berita</span>
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('queue');
                    setYoutubeModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] border border-[#FCA5A5]/35 rounded-lg whitespace-nowrap shadow-xs"
                >
                  <Youtube className="w-3.5 h-3.5 text-[#FECACA]" />
                  <span>Buat dari YouTube</span>
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('queue');
                    setQuickStoryBrandOverride(null);
                    setQuickStoryModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] border border-[#C4B5FD]/35 rounded-lg whitespace-nowrap shadow-xs"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#DDD6FE]" />
                  <span>Story Harian AI</span>
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('queue');
                    setBusinessMachineImportOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#162A47] border border-[#93C5FD]/35 rounded-lg whitespace-nowrap shadow-xs"
                  title="Impor file .json hasil Modul 02-03 obee Business Machine (Meta Ads, Konten IG & info produk)"
                >
                  <Briefcase className="w-3.5 h-3.5 text-[#FDBA74]" />
                  <span>Impor Business Machine</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubTab('queue');
                  handleAddManualItem();
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Entri Baru</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSuperAdmin && canEdit && cloudScheduleMode.configured && (
                <button
                  type="button"
                  onClick={() => setRecoveryModalOpen(true)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#FEF3C7] bg-[#92400E] hover:bg-[#78350F] border border-[#F59E0B]/45 rounded-lg whitespace-nowrap shadow-xs"
                >
                  <CloudDownload className="w-3.5 h-3.5 text-[#FDE68A]" />
                  <span>Pulihkan Jadwal Cloud</span>
                </button>
              )}
              {isSuperAdmin && canEdit && (
                <button
                  type="button"
                  onClick={() => setAgencyHubModalOpen(true)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#4C1D95] hover:bg-[#3B0764] border border-[#C4B5FD]/40 rounded-lg whitespace-nowrap shadow-xs"
                >
                  <Bot className="w-3.5 h-3.5 text-[#DDD6FE]" />
                  <span>Agency Hub &amp; Hermes</span>
                </button>
              )}
              {canEdit && items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCleanupModalOpen(true)}
                  title="Pilih cepat draft lama/duplikat, arsipkan, atau hapus massal secara aman"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] border border-[#FCA5A5]/40 rounded-lg whitespace-nowrap shadow-xs"
                >
                  <Trash2 className="w-3.5 h-3.5 text-[#FECACA]" />
                  <span>Rapikan / Hapus Massal</span>
                </button>
              )}
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => setBriefModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-lg disabled:opacity-40 whitespace-nowrap"
              >
                <ClipboardList className="w-3.5 h-3.5 text-[#5EEAD4]" />
                <span>Brief Produksi</span>
              </button>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() => {
                  exportQueueToCsv(filteredItems);
                  onNotify(`${filteredItems.length} item diekspor ke CSV.`);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh CSV</span>
              </button>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() => {
                  exportQueueToMarkdown(filteredItems);
                  onNotify(`${filteredItems.length} item diekspor ke Markdown.`);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-lg disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Markdown</span>
              </button>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() => {
                  exportJsonFile(filteredItems, 'content-queue.json');
                  onNotify(`${filteredItems.length} item diekspor ke JSON.`);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#DF5B42] hover:bg-[#C94B33] rounded-lg disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                disabled={filteredItems.length === 0 && selectedBulkIds.length === 0}
                onClick={handleExportObeeMotionJson}
                title="Ekspor konten terfilter (atau item terpilih) ke format .json standar untuk KineticFlow, obeeMotion & CutFlow"
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] border border-[#2DD4BF]/35 rounded-lg disabled:opacity-40 whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5 text-[#99F6E4]" />
                <span>
                  {selectedBulkIds.length > 0
                    ? `Video Studio JSON (${selectedBulkIds.length})`
                    : 'Video Studio JSON'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Sub-Navigation Bar: Antrean | Threads Studio | Kalender 30 Hari AI | Webhook Auto-Publish */}
        <div className="px-3 py-2.5 sm:px-6 sm:py-3 bg-white border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 p-1 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('queue')}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'queue'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Antrean</span>
              <span className="hidden sm:inline">Antrean &amp; Guardrail</span>
              <span
                className={`font-mono tabular-nums ${
                  subTab === 'queue' ? 'text-[#5EEAD4]' : 'text-[#64748B]'
                }`}
              >
                ({items.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('threads')}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'threads'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <AtSign className="w-3.5 h-3.5 shrink-0" />
              <span>Threads Studio</span>
              <span
                className={`font-mono tabular-nums ${
                  subTab === 'threads' ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'
                }`}
              >
                ({threadsItemCount})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('calendar')}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'calendar'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Kalender</span>
              <span className="hidden sm:inline">Kalender 30 Hari AI</span>
              {calendarsByBrand[activeBrand.id] && (
                <span
                  className={`font-mono tabular-nums ${
                    subTab === 'calendar' ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'
                  }`}
                >
                  ({calendarsByBrand[activeBrand.id].slots.length})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSubTab('webhook')}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'webhook'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <Webhook className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Webhook</span>
              <span className="hidden sm:inline">Webhook Auto-Publish</span>
            </button>
          </div>

          {activeBrandWebhook.url && (
            <span className="font-mono text-[11px] sm:text-xs text-[#1A7A62] font-semibold">
              {activeBrandWebhook.isDedicated
                ? `Webhook Khusus ${activeBrand.brandName} (${activeBrandWebhook.provider})`
                : `Webhook Agensi siap (${activeBrandWebhook.provider})`}
            </span>
          )}
        </div>

        {subTab === 'threads' && (
          <Suspense fallback={<QueueSubPanelFallback label="Threads Studio" />}>
            <ThreadsStudioPanel
              brands={brands}
              activeBrand={activeBrand}
              onSelectBrand={onSelectBrand}
              allQueueItems={items}
              onAddQueueItems={onAddItems}
              onUpdateQueueItem={onUpdateItem}
              onDeleteQueueItem={onDeleteItem}
              onNotify={onNotify}
              isViewer={isViewer}
              incomingSourceItem={threadsSourceItem}
              onConsumeIncomingSource={() => setThreadsSourceItem(null)}
            />
          </Suspense>
        )}

        {subTab === 'calendar' && (
          <Suspense fallback={<QueueSubPanelFallback label="Kalender Konten" />}>
            <ContentCalendarPanel
              activeBrand={activeBrand}
              campaigns={campaigns}
              savedCalendar={calendarsByBrand[activeBrand.id] ?? null}
              onSaveCalendar={onSaveCalendar}
              onAddQueueItems={onAddItems}
              onSwitchToQueue={() => setSubTab('queue')}
              onNotify={onNotify}
            />
          </Suspense>
        )}

        {subTab === 'webhook' && (
          <Suspense fallback={<QueueSubPanelFallback label="Panel Auto-Publish & Webhook" />}>
            <WebhookPublishPanel
              brands={brands}
              activeBrand={activeBrand}
              onSelectBrand={onSelectBrand}
              profiles={webhookProfiles}
              authTokensByScope={authTokensByScope}
              onChangeSharedConfig={(nextShared: WebhookConfig) =>
                onChangeWebhookProfiles((prev) => ({ ...prev, shared: nextShared }))
              }
              onChangeBrandOverride={(brandId: string, nextOverride: BrandWebhookOverride) =>
                onChangeWebhookProfiles((prev) => ({
                  ...prev,
                  byBrand: { ...prev.byBrand, [brandId]: nextOverride },
                }))
              }
              onChangeAuthToken={onChangeAuthToken}
              activeBrandReadyItems={activeBrandReadyItems}
              allReadyItems={allReadyForWebhookItems}
              logs={webhookLogs}
              isSending={isSendingWebhookBatch}
              onSendTestPing={handleSendTestPing}
              onSendReelsStructureTest={handleSendReelsStructureTest}
              onSendActiveBrandReady={handleSendActiveBrandReady}
              onSendAllClientsAutoRoute={handleSendAllClientsAutoRoute}
              isCloudConnected={Boolean(cloudWorkspaceId)}
              syncStatus={webhookSyncStatus}
              syncError={webhookSyncError}
              lastSyncedAt={webhookLastSyncedAt}
              onSaveToCloudNow={onSaveWebhookProfilesNow}
              onReloadFromCloud={onReloadWebhookProfilesFromCloud}
            />
          </Suspense>
        )}

        {subTab === 'queue' && (
          <>
            <DailyCommandCenterPanel
              brands={brands}
              activeBrand={activeBrand}
              items={items}
              canEdit={canEdit}
              onOpenVisualStudio={(itemId) => openItemEditor(itemId, true)}
              onOpenMobileHandoff={(item) => openMobileHandoffForItem(item)}
              onQuickMarkPublished={(item) => {
                if (item.status !== 'Published') {
                  handleTogglePublished(item);
                }
              }}
              onOpenQuickStoryForBrand={(brandName) => {
                setQuickStoryBrandOverride(brandName ?? null);
                setQuickStoryModalOpen(true);
              }}
              onApplyTodayFilter={() => {
                setDateHorizon('today');
                setStatusFilter('All');
                setQueueDisplayMode('table');
              }}
            />

        {/* Filter Toolbar */}
        <div className="px-6 py-4 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E6DFD5] rounded-lg">
            {STATUS_FILTERS.map((st) => {
              const active = statusFilter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? st.id === 'Published'
                        ? 'bg-[#1A7A62] text-white'
                        : 'bg-[#162A47] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  {st.label}{' '}
                  <span
                    className={`font-mono tabular-nums ml-1 ${
                      active ? 'text-[#5EEAD4]' : 'text-[#64748B]'
                    }`}
                  >
                    {counts[st.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul atau isi konten..."
                className="w-full sm:w-64 h-9 pl-9 pr-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>

            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              aria-label="Filter klien"
              className="h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            >
              {queueBrandOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              aria-label="Filter kanal"
              className="h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            >
              {channels.map((ch) => (
                <option key={ch} value={ch}>
                  {ch === 'All' ? 'Semua Kanal' : ch}
                </option>
              ))}
            </select>

            <select
              value={String(autoArchiveDays)}
              onChange={(e) => {
                const raw = Number(e.target.value);
                const next: AutoArchiveDaysOption =
                  raw === 0 || raw === 14 || raw === 30 ? raw : 7;
                setAutoArchiveDays(next);
                try {
                  localStorage.setItem(AUTO_ARCHIVE_STORAGE_KEY, String(next));
                } catch {
                  // ignore storage errors
                }
                if (next === 0 && statusFilter === 'Archived') {
                  setStatusFilter('All');
                }
                onNotify(
                  next === 0
                    ? 'Auto-Arsip dimatikan — semua konten Published tampil di antrean utama.'
                    : `Auto-Arsip aktif: konten Published > ${next} hari otomatis dipindah ke tab Arsip.`
                );
              }}
              aria-label="Pengaturan Auto-Arsip Published"
              title="Konten Published yang lebih lama dari batas hari ini otomatis pindah ke tab Arsip (tidak dihapus)"
              className="h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            >
              <option value="7">Auto-Arsip: 7 Hari</option>
              <option value="14">Auto-Arsip: 14 Hari</option>
              <option value="30">Auto-Arsip: 30 Hari</option>
              <option value="0">Auto-Arsip: Mati</option>
            </select>
          </div>
        </div>

        {statusFilter === 'Archived' && (
          <div className="px-6 py-2.5 bg-slate-50 border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
            <div>
              <span className="font-bold text-[#162A47]">
                Arsip Otomatis ({counts.Archived} konten Published &ge; {autoArchiveDays} hari):
              </span>{' '}
              <span>
                Seluruh konten, caption, dan Visual Studio tetap tersimpan aman untuk Repurpose, audit, atau dijadwalkan ulang kapan saja.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStatusFilter('All')}
              className="h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-md hover:bg-[#FAF6F0] whitespace-nowrap"
            >
              Kembali ke Antrean Aktif
            </button>
          </div>
        )}

        {brandFilter === ARCHIVED_BRAND_FILTER && archivedBrandSummary.count > 0 && (
          <div className="px-6 py-2.5 bg-[#FFF7ED] border-b border-[#F3D8B6] flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A3412]">
            <div>
              <span className="font-bold">Arsip / Brand Dihapus ({archivedBrandSummary.count} konten):</span>{' '}
              <span>{archivedBrandSummary.names.join(', ')}.</span>{' '}
              <span className="text-[#B45309]">
                Centang item di bawah untuk hapus massal jika sudah tidak diperlukan.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBrandFilter('All')}
              className="h-7 px-2.5 text-[11px] font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-md hover:bg-[#FAF6F0] whitespace-nowrap"
            >
              Kembali ke Semua Klien
            </button>
          </div>
        )}

        {/* Display Mode Switcher (Tabel vs Kalender Pantau) & Quick Date Horizon Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-white border-b border-[#E6DFD5] flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
          {queueDisplayMode === 'table' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Semua Tanggal', count: horizonCounts.all },
                  { id: 'today', label: 'Hari Ini', count: horizonCounts.today },
                  { id: 'week', label: '7 Hari Ke Depan', count: horizonCounts.week },
                  { id: 'unscheduled', label: 'Belum Dijadwalkan', count: horizonCounts.unscheduled },
                ] as Array<{ id: DateHorizonOption; label: string; count: number }>
              ).map((opt) => {
                const active = dateHorizon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDateHorizon(opt.id)}
                    className={`h-7 px-2.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FFF5EA] text-[#C65F0E] border-[#E87D1E]/50'
                        : 'bg-[#FAF6F0] text-[#475569] border-[#E6DFD5] hover:text-[#162A47]'
                    }`}
                  >
                    {opt.label}{' '}
                    <span className="font-mono tabular-nums ml-0.5">({opt.count})</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-xs font-semibold text-[#475569]">
              Mode <strong className="text-[#162A47]">Kalender Pantau</strong> — klik status di bawah untuk menyaring <em>Scheduled</em>, <em>Published</em>, atau <em>Lewat Jadwal</em>.
            </div>
          )}

          <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
            {queueDisplayMode === 'table' && (
              <div className="inline-flex items-center gap-1.5 h-8 px-2.5 bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg">
                <ArrowUpDown
                  className={`w-3.5 h-3.5 shrink-0 ${
                    scheduleSort !== 'updated-desc' ? 'text-[#E87D1E]' : 'text-[#64748B]'
                  }`}
                />
                <label htmlFor="queue-schedule-sort" className="sr-only">
                  Urutkan antrean konten
                </label>
                <select
                  id="queue-schedule-sort"
                  value={scheduleSort}
                  onChange={(e) => setScheduleSort(e.target.value as ScheduleSortOption)}
                  className="text-xs font-semibold text-[#162A47] bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="updated-desc">Urut: Terakhir Diubah</option>
                  <option value="schedule-asc">Jadwal: Terdekat → Terjauh</option>
                  <option value="schedule-desc">Jadwal: Terbaru → Terlama</option>
                </select>
              </div>
            )}

            <div className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center p-0.5 bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg">
              <button
                type="button"
                onClick={() => setQueueDisplayMode('table')}
                className={`inline-flex items-center justify-center gap-1.5 h-8 sm:h-7 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  queueDisplayMode === 'table'
                    ? 'bg-[#162A47] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5 shrink-0" />
                <span>Tabel</span>
              </button>
              <button
                type="button"
                onClick={() => setQueueDisplayMode('calendar')}
                className={`inline-flex items-center justify-center gap-1.5 h-8 sm:h-7 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  queueDisplayMode === 'calendar'
                    ? 'bg-[#162A47] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span>Kalender Pantau</span>
              </button>
            </div>
          </div>
        </div>

        {/* Viewer Mode Notice Banner */}
        {isViewer && (
          <div className="px-6 py-3 bg-[#EEF2FF] border-b border-[#C7D2FE] text-xs text-[#1E3A8A] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Mode Review Klien (Viewer):</strong> Anda dapat membuka{' '}
              <strong>Pratinjau HP</strong> pada setiap konten untuk memberi{' '}
              <strong>ACC / Catatan Revisi</strong>. Pengeditan naskah, jadwal, dan webhook dikunci untuk Owner/Editor.
            </span>
          </div>
        )}

        {/* 1-Click Auto-Poster Action Strip */}
        {canEdit && filteredItems.length > 0 && (() => {
          const missingVisualItems = filteredItems.filter((it) => !it.imageUrl);
          return (
            <div className="px-6 py-3 bg-white border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#475569]">
                <strong className="text-[#162A47]">Poster Otomatis Brand Guideline:</strong>{' '}
                {missingVisualItems.length > 0 ? (
                  <span>
                    <strong className="font-mono text-[#D26D14]">{missingVisualItems.length}</strong> dari{' '}
                    <strong className="font-mono text-[#162A47]">{filteredItems.length}</strong> slot di daftar ini belum memiliki poster.
                  </span>
                ) : (
                  <span className="text-[#1A7A62] font-semibold">
                    Semua {filteredItems.length} slot di daftar ini sudah memiliki poster siap kirim!
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {missingVisualItems.length > 0 && (
                  <button
                    type="button"
                    disabled={Boolean(bulkPosterProgress)}
                    onClick={() => handleBulkGeneratePosters(missingVisualItems)}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {bulkPosterProgress ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>
                          Membuat Poster {bulkPosterProgress.done}/{bulkPosterProgress.total}...
                        </span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>1-Klik Poster Semua Slot ({missingVisualItems.length})</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  disabled={Boolean(bulkPosterProgress)}
                  onClick={() => handleBulkGeneratePosters(filteredItems)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {bulkPosterProgress && missingVisualItems.length === 0 ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>
                        Membuat Ulang {bulkPosterProgress.done}/{bulkPosterProgress.total}...
                      </span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Buat Ulang Semua ({filteredItems.length})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })()}

        {/* Bulk Action Bar (appears when 1 or more visible rows are checked) */}
        {(() => {
          const visibleSelectedSet = new Set(selectedBulkIds);
          const selectedBulkItems = filteredItems.filter((it) => visibleSelectedSet.has(it.id));
          if (selectedBulkItems.length === 0) return null;

          const applyBulkItems = (updated: ContentQueueItem[]) => {
            if (onBulkUpdateItems) {
              onBulkUpdateItems(updated);
            } else {
              updated.forEach((it) => onUpdateItem(it));
            }
          };

          const handleBulkStatus = () => {
            const now = new Date().toISOString();
            const updated = selectedBulkItems.map((it) => {
              if (bulkStatusTarget === 'Published' && it.cloudScheduleMessageId) {
                void requestCancelCloudWebhookSchedule(it.cloudScheduleMessageId).catch(
                  () => undefined
                );
              }
              return {
                ...it,
                status: bulkStatusTarget,
                publishedAt:
                  bulkStatusTarget === 'Published' ? it.publishedAt || now : undefined,
                autoPublishEnabled:
                  bulkStatusTarget === 'Published' ? false : it.autoPublishEnabled,
                cloudScheduleMessageId:
                  bulkStatusTarget === 'Published' ? undefined : it.cloudScheduleMessageId,
                cloudScheduleAtIso:
                  bulkStatusTarget === 'Published' ? undefined : it.cloudScheduleAtIso,
                updatedAt: now,
              };
            });
            applyBulkItems(updated);
            setSelectedBulkIds([]);
            setConfirmBulkDelete(false);
            onNotify(
              `${updated.length} konten berhasil diubah statusnya menjadi "${bulkStatusTarget}".`
            );
          };

          const handleBulkAutoPublish = (enabled: boolean) => {
            const now = new Date().toISOString();
            const eligible = selectedBulkItems.filter((it) => it.status !== 'Published');
            if (eligible.length === 0) {
              onNotify('Semua konten terpilih sudah berstatus Published.');
              return;
            }
            const updated = eligible.map((it) => ({
              ...it,
              scheduledFor: it.scheduledFor || getOffsetYmd(1),
              scheduledTime: normalizeScheduledTime(
                it.scheduledTime || extractScheduledTimeFromString(it.scheduledFor) || '09:00'
              ),
              status:
                enabled && (it.status === 'Draft' || it.status === 'In Production')
                  ? ('Scheduled' as QueueStatus)
                  : it.status,
              autoPublishEnabled: enabled,
              autoPublishError: undefined,
              updatedAt: now,
            }));
            applyBulkItems(updated);
            setSelectedBulkIds([]);
            onNotify(
              enabled
                ? `Auto-Publish Terjadwal diaktifkan untuk ${updated.length} konten.`
                : `Auto-Publish Terjadwal dimatikan untuk ${updated.length} konten.`
            );
          };

          const handleBulkWebhookSend = async () => {
            if (isSendingWebhookBatch) return;
            setIsSendingWebhookBatch(true);
            try {
              const byBrand = new Map<string, ContentQueueItem[]>();
              for (const item of selectedBulkItems) {
                const key = item.brandName || activeBrand.brandName;
                const list = byBrand.get(key) ?? [];
                list.push(item);
                byBrand.set(key, list);
              }
              for (const [bName, groupItems] of byBrand.entries()) {
                await dispatchToWebhook(groupItems, { targetBrandName: bName });
              }
              setSelectedBulkIds([]);
            } finally {
              setIsSendingWebhookBatch(false);
            }
          };

          const handleBulkDeleteConfirm = () => {
            const idsToDelete = selectedBulkItems.map((it) => it.id);
            if (selectedId && idsToDelete.includes(selectedId)) {
              setSelectedId(null);
            }
            if (onBulkDeleteItems) {
              onBulkDeleteItems(idsToDelete);
            } else {
              idsToDelete.forEach((id) => onDeleteItem(id));
            }
            setSelectedBulkIds([]);
            setConfirmBulkDelete(false);
            onNotify(`${idsToDelete.length} konten berhasil dihapus dari Content Queue.`);
          };

          return (
            <div className="px-6 py-3 bg-[#162A47] text-white border-b border-[#0F1E33] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-bold font-mono tabular-nums text-[#5EEAD4]">
                  {selectedBulkItems.length} dipilih
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBulkIds([]);
                    setConfirmBulkDelete(false);
                  }}
                  className="text-xs text-white/80 hover:text-white underline whitespace-nowrap"
                >
                  Batal pilih
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canEdit && (
                  <>
                    <div className="inline-flex items-center gap-1.5">
                      <select
                        aria-label="Pilih status massal"
                        value={bulkStatusTarget}
                        onChange={(e) => setBulkStatusTarget(e.target.value as QueueStatus)}
                        className="h-8 px-2 text-xs font-semibold text-[#162A47] bg-white rounded-md focus:outline-none"
                      >
                        <option value="Draft">Draft</option>
                        <option value="In Production">In Production</option>
                        <option value="Approved">Approved</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Published">Published</option>
                      </select>
                      <button
                        type="button"
                        onClick={handleBulkStatus}
                        className="h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md whitespace-nowrap"
                      >
                        Ubah Status
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!canBulkOps) {
                          handleLockedBulkOps();
                          return;
                        }
                        setBulkScheduleOpen(true);
                      }}
                      title={
                        canBulkOps
                          ? 'Jadwalkan massal banyak konten sekaligus'
                          : 'Tersedia di paket Agensi — klik untuk upgrade'
                      }
                      className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                        canBulkOps
                          ? 'text-[#162A47] bg-[#F59E3F] hover:bg-[#E87D1E] hover:text-white'
                          : 'text-white/90 bg-white/10 hover:bg-white/20 border border-[#FCD34D]/50'
                      }`}
                    >
                      {canBulkOps ? (
                        <CalendarClock className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#FCD34D]" />
                      )}
                      <span>Auto-Jadwal WIB</span>
                      {!canBulkOps && (
                        <span className="px-1 py-0.5 text-[9px] font-bold bg-[#FCD34D]/20 text-[#FCD34D] rounded">
                          AGENSI
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!canBulkOps) {
                          handleLockedBulkOps();
                          return;
                        }
                        setConfirmBulkDelete(false);
                        setBulkTransferOpen(true);
                      }}
                      title={
                        canBulkOps
                          ? 'Pindahkan atau duplikat konten terpilih ke Brand Brain lain'
                          : 'Tersedia di paket Agensi — klik untuk upgrade'
                      }
                      className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white rounded-md whitespace-nowrap transition-colors ${
                        canBulkOps
                          ? 'bg-white/10 hover:bg-white/20 border border-white/25'
                          : 'bg-white/10 hover:bg-white/20 border border-[#FCD34D]/50'
                      }`}
                    >
                      {canBulkOps ? (
                        <ArrowRightLeft className="w-3.5 h-3.5 text-[#F59E3F]" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#FCD34D]" />
                      )}
                      <span>Pindah / Salin Brand</span>
                      {!canBulkOps && (
                        <span className="px-1 py-0.5 text-[9px] font-bold bg-[#FCD34D]/20 text-[#FCD34D] rounded">
                          AGENSI
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBulkAutoPublish(true)}
                      title="Aktifkan Auto-Publish WIB untuk semua konten terpilih"
                      className="h-8 px-2.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-md whitespace-nowrap"
                    >
                      Aktifkan Auto-Publish
                    </button>

                    <button
                      type="button"
                      disabled={isSendingWebhookBatch}
                      onClick={() => void handleBulkWebhookSend()}
                      title="Kirim semua konten terpilih langsung ke Webhook sekarang juga (tanpa menunggu jadwal)"
                      className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-md disabled:opacity-50 whitespace-nowrap"
                    >
                      {isSendingWebhookBatch ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Kirim Sekarang</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => handleCopyWhatsAppReview(selectedBulkItems)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-md whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  <span>Salin Paket WA</span>
                </button>

                {canEdit &&
                  (confirmBulkDelete ? (
                    <div className="inline-flex items-center gap-1.5 bg-[#DF5B42]/20 border border-[#DF5B42] px-2.5 py-1 rounded-md">
                      <span className="text-[11px] font-semibold text-white whitespace-nowrap">
                        Hapus {selectedBulkItems.length} item?
                      </span>
                      <button
                        type="button"
                        onClick={handleBulkDeleteConfirm}
                        className="h-6 px-2 text-[11px] font-bold text-white bg-[#DF5B42] hover:bg-[#C94B33] rounded"
                      >
                        Ya, Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkDelete(false)}
                        className="h-6 px-2 text-[11px] font-semibold text-white/85 hover:text-white"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmBulkDelete(true)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#FCA5A5] hover:text-white hover:bg-[#DF5B42] border border-[#FCA5A5]/40 rounded-md whitespace-nowrap transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  ))}
              </div>
            </div>
          );
        })()}

        {/* Active Auto-Publish Scheduled Queue Strip */}
        {autoPublishScheduler.armedItems.length > 0 && (
          <div className="px-5 py-3.5 bg-[#F2FBF8] border-b border-[#1A7A62]/25 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#162A47]">
                <CalendarClock className="w-4 h-4 text-[#1A7A62] shrink-0" />
                <span>
                  Auto-Publish Terjadwal Aktif ({autoPublishScheduler.armedItems.length} konten)
                </span>
                {autoPublishScheduler.isRunning && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A7A62]">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Mengirim jadwal jatuh tempo...</span>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {autoPublishScheduler.armedItems.slice(0, 4).map((entry) => (
                  <button
                    key={entry.item.id}
                    type="button"
                    onClick={() => openItemEditor(entry.item.id, true)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors ${
                      entry.isDue
                        ? 'bg-[#FFF7ED] border-[#F59E3F]/60 text-[#9A3412] hover:bg-[#FFEDD5]'
                        : 'bg-white border-[#1A7A62]/30 text-[#162A47] hover:bg-[#E6F4F0]'
                    }`}
                  >
                    <Clock className="w-3 h-3 text-[#1A7A62] shrink-0" />
                    <span className="truncate max-w-[140px]">{entry.item.title}</span>
                    <span className="font-mono text-[10px] text-[#475569]">
                      · {formatScheduledCountdown(entry.scheduledMs, autoPublishScheduler.lastCheckedAt)}
                    </span>
                  </button>
                ))}
                {autoPublishScheduler.armedItems.length > 4 && (
                  <span className="text-[11px] text-[#64748B] self-center">
                    +{autoPublishScheduler.armedItems.length - 4} lainnya
                  </span>
                )}
              </div>
            </div>

            {autoPublishScheduler.dueCount > 0 && (
              <button
                type="button"
                disabled={autoPublishScheduler.isRunning}
                onClick={() => void autoPublishScheduler.runDueNow()}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0 self-start md:self-center"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim Jatuh Tempo ({autoPublishScheduler.dueCount})</span>
              </button>
            )}
          </div>
        )}

        {/* Inline Editor, Guardrail & Visual Studio (Positioned directly above table so it is immediately visible) */}
        {selectedItem && (
          <div
            ref={editorRef}
            className="p-3.5 sm:p-6 bg-[#FFFDF9] border-b-2 border-[#1A7A62]/45 space-y-4 sm:space-y-5 scroll-mt-20"
          >
            <div className="flex flex-col gap-3 pb-3.5 sm:pb-4 border-b border-[#E6DFD5]">
              {/* Title Row + Pinned Close Button on Mobile */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] sm:text-xs text-[#1A7A62] font-semibold leading-snug">
                    Editor Konten, Visual Studio &amp; Guardrail · {selectedItem.brandName} ·{' '}
                    {selectedItem.channel}
                  </div>
                  <h3 className="text-base font-bold text-[#162A47] mt-0.5 leading-snug">
                    {selectedItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileEditorActionsOpen(false);
                    setSelectedId(null);
                  }}
                  aria-label="Tutup editor"
                  className="sm:hidden inline-flex items-center justify-center w-8 h-8 shrink-0 text-[#475569] hover:text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Mobile Compact Editor Action Grid + Expandable Secondary Actions */}
              <div className="sm:hidden space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTeleprompterInitialTab('prompter');
                      setTeleprompterItem(selectedItem);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#162A47] rounded-lg whitespace-nowrap"
                  >
                    <MonitorPlay className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" />
                    <span>Teleprompter</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewItemId(selectedItem.id)}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-[#162A47] bg-[#EEF7F4] hover:bg-[#DCEFE9] border border-[#1A7A62]/35 rounded-lg whitespace-nowrap"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                    <span>Pratinjau HP</span>
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      disabled={checkingGuardrailId === selectedItem.id}
                      onClick={() => handleRunGuardrail(selectedItem)}
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap"
                    >
                      {checkingGuardrailId === selectedItem.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          <span>Mengaudit...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>Cek Guardrail AI</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileEditorActionsOpen((prev) => !prev)}
                    aria-expanded={mobileEditorActionsOpen}
                    className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg whitespace-nowrap ${
                      canEdit ? '' : 'col-span-2'
                    }`}
                  >
                    <span>Aksi Lainnya</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#64748B] transition-transform ${
                        mobileEditorActionsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {mobileEditorActionsOpen && (
                  <div className="grid grid-cols-2 gap-2 p-2.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleTogglePublished(selectedItem)}
                        className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold rounded-lg whitespace-nowrap border transition-colors ${
                          selectedItem.status === 'Published'
                            ? 'text-[#1A7A62] bg-[#E6F4F0] border-[#1A7A62]/40'
                            : 'text-[#162A47] bg-white border-[#DDD4C7]'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                        <span>
                          {selectedItem.status === 'Published' ? 'Sudah Tayang ✓' : 'Tandai Tayang'}
                        </span>
                      </button>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleDuplicateItem(selectedItem)}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                      >
                        <CopyPlus className="w-3.5 h-3.5 text-[#475569] shrink-0" />
                        <span>Duplikat</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setTeleprompterInitialTab('broll');
                        setTeleprompterItem(selectedItem);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
                    >
                      <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                      <span>B-Roll Flow</span>
                    </button>
                    <a
                      href={buildObeeMotionDeepLink(obeeMotionUrl, selectedItem, brands).url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => handleObeeMotionDeepLinkClick(selectedItem, e)}
                      className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap ${
                        canEcosystemBridge ? 'bg-[#0F766E] hover:bg-[#115E59]' : 'bg-[#64748B] hover:bg-[#475569]'
                      }`}
                    >
                      {canEcosystemBridge ? (
                        <Film className="w-3.5 h-3.5 text-[#99F6E4] shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" />
                      )}
                      <span>KineticFlow</span>
                      {!canEcosystemBridge && (
                        <span className="px-1 py-0.5 text-[9px] font-bold bg-[#FEF3E7]/20 text-[#FCD34D] rounded">
                          PRO
                        </span>
                      )}
                    </a>
                    <a
                      href={buildObeeMotionDeepLink(obeeMotionStudioUrl, selectedItem, brands).url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => handleObeeMotionStudioDeepLinkClick(selectedItem, e)}
                      className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap ${
                        canEcosystemBridge ? 'bg-[#0E7490] hover:bg-[#155E75]' : 'bg-[#64748B] hover:bg-[#475569]'
                      }`}
                    >
                      {canEcosystemBridge ? (
                        <Clapperboard className="w-3.5 h-3.5 text-[#A5F3FC] shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" />
                      )}
                      <span>obeeMotion</span>
                      {!canEcosystemBridge && (
                        <span className="px-1 py-0.5 text-[9px] font-bold bg-[#FEF3E7]/20 text-[#FCD34D] rounded">
                          PRO
                        </span>
                      )}
                    </a>
                    <a
                      href={buildObeeMotionDeepLink(cutFlowStudioUrl, selectedItem, brands).url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => handleCutFlowStudioDeepLinkClick(selectedItem, e)}
                      className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap ${
                        canEcosystemBridge ? 'bg-[#C2410C] hover:bg-[#9A3412]' : 'bg-[#64748B] hover:bg-[#475569]'
                      }`}
                    >
                      {canEcosystemBridge ? (
                        <Scissors className="w-3.5 h-3.5 text-[#FED7AA] shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" />
                      )}
                      <span>CutFlow</span>
                      {!canEcosystemBridge && (
                        <span className="px-1 py-0.5 text-[9px] font-bold bg-[#FEF3E7]/20 text-[#FCD34D] rounded">
                          PRO
                        </span>
                      )}
                    </a>
                    <a
                      href={getMicroToolUrlForItem(selectedItem)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!canEcosystemBridge) {
                          e.preventDefault();
                          handleLockedEcosystemBridge();
                        }
                      }}
                      title={
                        canEcosystemBridge
                          ? 'Jadikan konten ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)'
                          : 'Tersedia mulai paket Pro — klik untuk upgrade'
                      }
                      className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap ${
                        canEcosystemBridge ? 'bg-[#4F46E5] hover:bg-[#4338CA]' : 'bg-[#64748B] hover:bg-[#475569]'
                      }`}
                    >
                      {canEcosystemBridge ? (
                        <Wrench className="w-3.5 h-3.5 text-[#C7D2FE] shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" />
                      )}
                      <span>Micro-Tool</span>
                      {!canEcosystemBridge && (
                        <span className="px-1 py-0.5 text-[9px] font-bold bg-[#FEF3E7]/20 text-[#FCD34D] rounded">
                          PRO
                        </span>
                      )}
                    </a>
                    <button
                      type="button"
                      onClick={openObeeMotionSettings}
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                    >
                      <Settings2 className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                      <span>URL Video</span>
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setRepurposeItem(selectedItem)}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                      >
                        <Repeat className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                        <span>Repurpose 4 Kanal</span>
                      </button>
                    )}
                    {canEdit && selectedItem.channel.trim().toLowerCase() !== 'threads' && (
                      <button
                        type="button"
                        onClick={() => {
                          setThreadsSourceItem(selectedItem);
                          setSubTab('threads');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                      >
                        <AtSign className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                        <span>Utas Threads</span>
                      </button>
                    )}
                    {canEdit && onSendToSeoStudio && (
                      <button
                        type="button"
                        onClick={() => onSendToSeoStudio(selectedItem)}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap"
                      >
                        <Clapperboard className="w-3.5 h-3.5 text-[#F59E3F] shrink-0" />
                        <span>Buat Script</span>
                      </button>
                    )}
                    {(selectedItem.agentSource === 'seo' ||
                      /blog|seo|artikel/i.test(`${selectedItem.channel} ${selectedItem.contentType}`)) && (
                      <button
                        type="button"
                        disabled={exportingPdfId === selectedItem.id}
                        onClick={() => handleExportQueueItemPdf(selectedItem)}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#EAF1F8] border border-[#CBD5E1] rounded-lg disabled:opacity-60 whitespace-nowrap"
                      >
                        {exportingPdfId === selectedItem.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A7A62] shrink-0" />
                        ) : (
                          <FileDown className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                        )}
                        <span>{exportingPdfId === selectedItem.id ? 'Menyusun...' : 'Export .PDF'}</span>
                      </button>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        disabled={sendingWebhookId === selectedItem.id}
                        onClick={() => handleSendSingleWebhook(selectedItem)}
                        title="Kirim langsung sekarang ke Webhook (tanpa menunggu jadwal)"
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap"
                      >
                        {sendingWebhookId === selectedItem.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span>Mengirim...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5 shrink-0" />
                            <span>Kirim Sekarang</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Desktop Full Editor Action Toolbar */}
              <div className="hidden sm:flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewItemId(selectedItem.id)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-[#EEF7F4] hover:bg-[#DCEFE9] border border-[#1A7A62]/35 rounded-lg whitespace-nowrap"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#1A7A62]" />
                  <span>Pratinjau HP &amp; Review</span>
                </button>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => handleDuplicateItem(selectedItem)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                  >
                    <CopyPlus className="w-3.5 h-3.5 text-[#475569]" />
                    <span>Duplikat</span>
                  </button>
                )}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => handleTogglePublished(selectedItem)}
                    className={`inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg whitespace-nowrap border transition-colors ${
                      selectedItem.status === 'Published'
                        ? 'text-[#1A7A62] bg-[#E6F4F0] border-[#1A7A62]/40 hover:bg-[#D5ECE6]'
                        : 'text-[#162A47] bg-white border-[#DDD4C7] hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>
                      {selectedItem.status === 'Published' ? 'Sudah Tayang ✓' : 'Tandai Tayang'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openMobileHandoffForItem(selectedItem)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#DDD6FE]" />
                  <span>Buka di HP (QR)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTeleprompterInitialTab('prompter');
                    setTeleprompterItem(selectedItem);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#162A47] rounded-lg whitespace-nowrap"
                >
                  <MonitorPlay className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  <span>Teleprompter</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTeleprompterInitialTab('broll');
                    setTeleprompterItem(selectedItem);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  <span>B-Roll Flow</span>
                </button>
                <div className="inline-flex items-center rounded-lg overflow-hidden shadow-xs">
                  <a
                    href={buildObeeMotionDeepLink(obeeMotionUrl, selectedItem, brands).url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleObeeMotionDeepLinkClick(selectedItem, e)}
                    title={
                      canEcosystemBridge
                        ? 'Kirim Brand, Judul, Naskah, Tagline & CTA ke KineticFlow (1-Klik Deep-Link + Auto-Copy)'
                        : 'Bridge 1-klik tersedia mulai paket Pro — klik untuk upgrade'
                    }
                    className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white whitespace-nowrap transition-colors ${
                      canEcosystemBridge ? 'bg-[#0F766E] hover:bg-[#115E59]' : 'bg-[#64748B] hover:bg-[#475569]'
                    }`}
                  >
                    {canEcosystemBridge ? (
                      <Film className="w-3.5 h-3.5 text-[#99F6E4]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#FCD34D]" />
                    )}
                    <span>KineticFlow</span>
                    {canEcosystemBridge ? (
                      <ExternalLink className="w-3 h-3 text-[#99F6E4]" />
                    ) : (
                      <span className="px-1 py-0.5 text-[9px] font-bold bg-black/20 text-[#FCD34D] rounded">
                        PRO
                      </span>
                    )}
                  </a>
                  <a
                    href={buildObeeMotionDeepLink(obeeMotionStudioUrl, selectedItem, brands).url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleObeeMotionStudioDeepLinkClick(selectedItem, e)}
                    title={
                      canEcosystemBridge
                        ? 'Kirim Brand, Judul, Naskah, Tagline, Warna Brand & CTA ke obeeMotion Studio (AI Explainer & B-Roll)'
                        : 'Bridge 1-klik tersedia mulai paket Pro — klik untuk upgrade'
                    }
                    className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white border-l border-white/20 whitespace-nowrap transition-colors ${
                      canEcosystemBridge ? 'bg-[#0E7490] hover:bg-[#155E75]' : 'bg-[#64748B] hover:bg-[#475569]'
                    }`}
                  >
                    {canEcosystemBridge ? (
                      <Clapperboard className="w-3.5 h-3.5 text-[#A5F3FC]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#FCD34D]" />
                    )}
                    <span>obeeMotion</span>
                    {canEcosystemBridge ? (
                      <ExternalLink className="w-3 h-3 text-[#A5F3FC]" />
                    ) : (
                      <span className="px-1 py-0.5 text-[9px] font-bold bg-black/20 text-[#FCD34D] rounded">
                        PRO
                      </span>
                    )}
                  </a>
                  <a
                    href={buildObeeMotionDeepLink(cutFlowStudioUrl, selectedItem, brands).url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleCutFlowStudioDeepLinkClick(selectedItem, e)}
                    title={
                      canEcosystemBridge
                        ? 'Kirim Brand, Judul, Naskah, Tagline, Warna Brand & CTA ke CutFlow Studio (AI Video Editor & Motion Director)'
                        : 'Bridge 1-klik tersedia mulai paket Pro — klik untuk upgrade'
                    }
                    className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-white border-l border-white/20 whitespace-nowrap transition-colors ${
                      canEcosystemBridge ? 'bg-[#C2410C] hover:bg-[#9A3412]' : 'bg-[#64748B] hover:bg-[#475569]'
                    }`}
                  >
                    {canEcosystemBridge ? (
                      <Scissors className="w-3.5 h-3.5 text-[#FED7AA]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#FCD34D]" />
                    )}
                    <span>CutFlow</span>
                    {canEcosystemBridge ? (
                      <ExternalLink className="w-3 h-3 text-[#FED7AA]" />
                    ) : (
                      <span className="px-1 py-0.5 text-[9px] font-bold bg-black/20 text-[#FCD34D] rounded">
                        PRO
                      </span>
                    )}
                  </a>
                  <button
                    type="button"
                    onClick={openObeeMotionSettings}
                    title="Atur URL Studio Video (KineticFlow, obeeMotion & CutFlow)"
                    aria-label="Atur URL Studio Video"
                    className="inline-flex items-center justify-center h-9 w-8 text-[#CCFBF1] bg-[#164E63] hover:bg-[#134E4A] border-l border-white/20 transition-colors"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <a
                  href={getMicroToolUrlForItem(selectedItem)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (!canEcosystemBridge) {
                      e.preventDefault();
                      handleLockedEcosystemBridge();
                    }
                  }}
                  title={
                    canEcosystemBridge
                      ? 'Jadikan konten ini Micro-Tool interaktif di obee Business Machine (Tab Tool & Canvas)'
                      : 'Tersedia mulai paket Pro — klik untuk upgrade'
                  }
                  className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                    canEcosystemBridge
                      ? 'text-[#4338CA] bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE]'
                      : 'text-[#64748B] bg-[#F8FAFC] hover:bg-[#FEF3E7] border border-[#FCD34D]'
                  }`}
                >
                  {canEcosystemBridge ? (
                    <Wrench className="w-3.5 h-3.5 text-[#4F46E5]" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#D97706]" />
                  )}
                  <span>Jadikan Micro-Tool</span>
                  {canEcosystemBridge ? (
                    <ExternalLink className="w-3 h-3 text-[#6366F1]" />
                  ) : (
                    <span className="px-1 py-0.5 text-[9px] font-bold bg-[#FEF3E7] text-[#B45309] border border-[#FCD34D] rounded">
                      PRO
                    </span>
                  )}
                </a>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => setRepurposeItem(selectedItem)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                  >
                    <Repeat className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>Repurpose 4 Kanal</span>
                  </button>
                )}
                {canEdit && selectedItem.channel.trim().toLowerCase() !== 'threads' && (
                  <button
                    type="button"
                    onClick={() => {
                      setThreadsSourceItem(selectedItem);
                      setSubTab('threads');
                    }}
                    title="Ubah draft ini menjadi utas cerita bersambung di Threads Studio"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                  >
                    <AtSign className="w-3.5 h-3.5 text-[#1A7A62]" />
                    <span>Utas Threads</span>
                  </button>
                )}
                {canEdit && onSendToSeoStudio && (
                  <button
                    type="button"
                    onClick={() => onSendToSeoStudio(selectedItem)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap"
                  >
                    <Clapperboard className="w-3.5 h-3.5 text-[#F59E3F]" />
                    <span>Buat Script / Artikel</span>
                  </button>
                )}
                {(selectedItem.agentSource === 'seo' ||
                  /blog|seo|artikel/i.test(`${selectedItem.channel} ${selectedItem.contentType}`)) && (
                  <button
                    type="button"
                    disabled={exportingPdfId === selectedItem.id}
                    onClick={() => handleExportQueueItemPdf(selectedItem)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#EAF1F8] border border-[#CBD5E1] rounded-lg disabled:opacity-60 whitespace-nowrap transition-colors"
                  >
                    {exportingPdfId === selectedItem.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A7A62]" />
                    ) : (
                      <FileDown className="w-3.5 h-3.5 text-[#1A7A62]" />
                    )}
                    <span>{exportingPdfId === selectedItem.id ? 'Menyusun PDF...' : 'Export .PDF'}</span>
                  </button>
                )}
                {canEdit && (
                  <button
                    type="button"
                    disabled={sendingWebhookId === selectedItem.id}
                    onClick={() => handleSendSingleWebhook(selectedItem)}
                    title="Kirim langsung sekarang ke Webhook (tanpa menunggu jadwal)"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap"
                  >
                    {sendingWebhookId === selectedItem.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Mengirim...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Kirim Sekarang</span>
                      </>
                    )}
                  </button>
                )}
                {canEdit && (
                  <button
                    type="button"
                    disabled={checkingGuardrailId === selectedItem.id}
                    onClick={() => handleRunGuardrail(selectedItem)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap"
                  >
                    {checkingGuardrailId === selectedItem.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Mengaudit...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Cek Guardrail AI</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileEditorActionsOpen(false);
                    setSelectedId(null);
                  }}
                  aria-label="Tutup editor"
                  className="inline-flex items-center gap-1 h-9 px-2.5 text-xs font-semibold text-[#475569] hover:text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg"
                >
                  <X className="w-4 h-4" />
                  <span>Tutup</span>
                </button>
              </div>
            </div>

            {/* Client Review & Approval Status Banner inside Editor */}
            {(selectedItem.approvalState && selectedItem.approvalState !== 'none') ||
            selectedItem.reviewNotes ? (
              <div
                className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-start justify-between gap-3 ${
                  selectedItem.approvalState === 'approved'
                    ? 'bg-[#EEF7F4] border-[#1A7A62]/35 text-[#162A47]'
                    : selectedItem.approvalState === 'changes_requested'
                      ? 'bg-[#FEF2F0] border-[#DF5B42]/40 text-[#991B1B]'
                      : 'bg-[#FFF8F1] border-[#E87D1E]/40 text-[#9A3412]'
                }`}
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Review Klien:{' '}
                      {selectedItem.approvalState === 'approved'
                        ? 'Disetujui (ACC)'
                        : selectedItem.approvalState === 'changes_requested'
                          ? 'Perlu Revisi'
                          : 'Menunggu Review Klien'}
                    </span>
                    {selectedItem.reviewedBy && (
                      <span className="font-normal opacity-80">
                        · oleh {selectedItem.reviewedBy}
                      </span>
                    )}
                  </div>
                  {selectedItem.reviewNotes && (
                    <p className="whitespace-pre-wrap leading-relaxed">
                      “{selectedItem.reviewNotes}”
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItemId(selectedItem.id)}
                  className="h-7 px-2.5 text-xs font-semibold bg-white border border-[#DDD4C7] text-[#162A47] rounded-md hover:bg-[#FAF6F0] whitespace-nowrap shrink-0"
                >
                  Buka Panel Review
                </button>
              </div>
            ) : null}

            {guardrailError && (
              <p className="text-xs font-medium text-[#DF5B42]" role="alert">
                {guardrailError}
              </p>
            )}

            {/* Guardrail Audit Result Box */}
            {selectedGuardrail && (
              <div className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-[#162A47]">
                    Hasil Brand &amp; Policy Guardrail:{' '}
                    <span className={verdictStyle(selectedGuardrail.verdict)}>
                      {selectedGuardrail.verdict}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleApplySafeRewrite(selectedItem, selectedGuardrail.safeRewrite)
                    }
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Terapkan Versi Aman</span>
                  </button>
                </div>

                <p className="text-xs text-[#334155] leading-relaxed">
                  {selectedGuardrail.summary}
                </p>

                {selectedGuardrail.matchedAvoidWords.length > 0 && (
                  <div className="text-xs font-semibold text-[#DF5B42]">
                    Kata pantangan terdeteksi: {selectedGuardrail.matchedAvoidWords.join(', ')}
                  </div>
                )}

                {selectedGuardrail.issues.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#E6DFD5]">
                    {selectedGuardrail.issues.map((issue, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-white border border-[#E6DFD5] rounded-lg text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#162A47]">{issue.category}</span>
                          <span
                            className={
                              issue.severity.toLowerCase().includes('high')
                                ? 'text-[#DF5B42] font-bold'
                                : issue.severity.toLowerCase().includes('medium')
                                ? 'text-[#D26D14] font-bold'
                                : 'text-[#1A7A62] font-bold'
                            }
                          >
                            Severity: {issue.severity}
                          </span>
                        </div>
                        {issue.excerpt && (
                          <div className="font-mono text-[#64748B]">“{issue.excerpt}”</div>
                        )}
                        <div className="text-[#334155]">{issue.reason}</div>
                        <div className="text-[#1A7A62] font-medium">Saran: {issue.suggestion}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="q-edit-title" className="block text-xs font-semibold text-[#475569] mb-1">
                  Judul Aset
                </label>
                <input
                  id="q-edit-title"
                  type="text"
                  value={selectedItem.title}
                  onChange={(e) =>
                    onUpdateItem({
                      ...selectedItem,
                      title: e.target.value,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="q-edit-channel" className="block text-xs font-semibold text-[#475569] mb-1">
                  Kanal Publikasi
                </label>
                <input
                  id="q-edit-channel"
                  type="text"
                  value={selectedItem.channel}
                  onChange={(e) =>
                    onUpdateItem({
                      ...selectedItem,
                      channel: e.target.value,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="w-full h-10 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="q-edit-published-url" className="block text-xs font-semibold text-[#475569] mb-1">
                  Link Tayang (Opsional)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="q-edit-published-url"
                    type="url"
                    value={selectedItem.publishedUrl || ''}
                    onChange={(e) =>
                      onUpdateItem({
                        ...selectedItem,
                        publishedUrl: e.target.value.trim() || undefined,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    placeholder="https://instagram.com/reel/..."
                    className="w-full h-10 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                  {selectedItem.publishedUrl &&
                    /^https?:\/\//i.test(selectedItem.publishedUrl) && (
                      <a
                        href={selectedItem.publishedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Buka link postingan"
                        className="inline-flex items-center justify-center w-10 h-10 shrink-0 text-[#1A7A62] bg-[#FAF6F0] hover:bg-[#E6F4F0] border border-[#DDD4C7] rounded-lg"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                </div>
              </div>
            </div>

            {/* WIB Scheduled Auto-Publish Controls */}
            {(() => {
              const targetWh = resolveWebhookTargetForBrand(undefined, selectedItem.brandName);
              let hostLabel = '';
              if (targetWh.url) {
                try {
                  hostLabel = new URL(targetWh.url).host;
                } catch {
                  hostLabel = targetWh.url;
                }
              }

              const handleScheduleCardUpdate = (nextItem: ContentQueueItem) => {
                const prevMessageId = selectedItem.cloudScheduleMessageId;
                onUpdateItem(nextItem);

                const isNowArmed = Boolean(
                  nextItem.autoPublishEnabled && nextItem.status !== 'Published'
                );
                if (!isNowArmed) {
                  if (prevMessageId) {
                    setCloudSyncingItemId(nextItem.id);
                    void requestCancelCloudWebhookSchedule(prevMessageId)
                      .then(() => {
                        onNotify('Jadwal Cloud Auto-Publish 24/7 dibatalkan.');
                      })
                      .catch(() => undefined)
                      .finally(() => {
                        setCloudSyncingItemId((curr) => (curr === nextItem.id ? null : curr));
                      });
                  }
                  return;
                }

                const scheduleChanged =
                  !selectedItem.autoPublishEnabled ||
                  nextItem.scheduledFor !== selectedItem.scheduledFor ||
                  nextItem.scheduledTime !== selectedItem.scheduledTime;

                if (scheduleChanged && cloudScheduleMode.configured) {
                  void syncItemToCloud(nextItem, prevMessageId, false);
                }
              };

              return (
                <AutoPublishScheduleCard
                  item={selectedItem}
                  webhookReady={Boolean(targetWh.url)}
                  webhookHostLabel={hostLabel}
                  nowMs={autoPublishScheduler.lastCheckedAt}
                  cloudScheduleMode={cloudScheduleMode}
                  isCloudSyncing={cloudSyncingItemId === selectedItem.id}
                  onUpdateItem={handleScheduleCardUpdate}
                  onSyncCloudNow={(currentItem) => {
                    void syncItemToCloud(currentItem, currentItem.cloudScheduleMessageId, false);
                  }}
                  onOpenWebhookTab={() => setSubTab('webhook')}
                />
              );
            })()}

            {/* Visual Studio & Public imageUrl Attachment (Also acts as Cover Reels 9:16) */}
            <Suspense fallback={<QueueSubPanelFallback label="Visual Studio" />}>
            <QueueVisualStudio
              activeBrand={selectedItemBrand}
              allowedBrandNames={allowedBrandNames}
              item={selectedItem}
              cloudWorkspaceId={cloudWorkspaceId}
              onSyncVisualDraft={
                onSyncVisualDraft && !isViewer
                  ? (draft) => onSyncVisualDraft(selectedItem.id, draft)
                  : undefined
              }
              onSyncDriveFolderId={onSyncDriveFolderId}
              onUpdateBrandFontStyle={
                onSaveBrand && !isViewer
                  ? (nextFontStyle) => {
                      const currentVisual = getBrandVisualIdentity(selectedItemBrand);
                      onSaveBrand({
                        ...selectedItemBrand,
                        visualIdentity: {
                          ...currentVisual,
                          fontStyle: nextFontStyle,
                        },
                        updatedAt: new Date().toISOString(),
                      });
                    }
                  : undefined
              }
              onAttachVisual={(imageUrl, imageAspectRatio, visualDraft) =>
                onUpdateItem({
                  ...selectedItem,
                  imageUrl,
                  imageAspectRatio,
                  ...(visualDraft ? { visualDraft } : {}),
                  mediaType: selectedItem.videoUrl ? 'video' : 'image',
                  updatedAt: new Date().toISOString(),
                })
              }
              onAttachCarousel={(coverUrl, carouselImageUrls, imageAspectRatio, visualDraft) =>
                onUpdateItem({
                  ...selectedItem,
                  imageUrl: coverUrl,
                  carouselImageUrls,
                  imageAspectRatio,
                  ...(visualDraft ? { visualDraft } : {}),
                  mediaType: selectedItem.videoUrl ? 'video' : 'carousel',
                  updatedAt: new Date().toISOString(),
                })
              }
              onRemoveVisual={() =>
                onUpdateItem({
                  ...selectedItem,
                  imageUrl: undefined,
                  carouselImageUrls: undefined,
                  imageAspectRatio: undefined,
                  visualDraft: undefined,
                  mediaType: selectedItem.videoUrl ? 'video' : 'image',
                  updatedAt: new Date().toISOString(),
                })
              }
              onOpenMobileHandoff={(opts) => openMobileHandoffForItem(selectedItem, opts)}
              onNotify={onNotify}
            />
            </Suspense>

            {(() => {
              const hasSlideDraftMarkers =
                /(?:^|\n)\s*(?:slide\s*\d+|poin\s*\d+|\[(?:hook|body|cta|b-roll|visual))/i.test(
                  selectedItem.body
                );
              const isPolishingThis = polishingCaptionId === selectedItem.id;
              const hasBackup = previousBodyBackupById[selectedItem.id] !== undefined;
              const hasSavedCarousel = Boolean(
                selectedItem.carouselImageUrls && selectedItem.carouselImageUrls.length > 1
              );

              return (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <label
                        htmlFor="q-edit-body"
                        className="text-xs font-semibold text-[#475569]"
                      >
                        Isi Naskah / Copy Siap Tayang
                      </label>
                      <span
                        title={`Caption otomatis mengikuti gaya bahasa, audiens, & pilar pertumbuhan Brand Brain "${selectedItemBrand.brandName}"`}
                        className="px-1.5 py-0.5 text-[10px] font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded"
                      >
                        Brand: {selectedItemBrand.brandName} ·{' '}
                        {getBrandModeLabel(resolveBrandMode(selectedItemBrand))}
                      </span>
                      {hasSlideDraftMarkers && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309] bg-[#FFF7ED] border border-[#FED7AA] rounded">
                          Masih format draf Slide
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!selectedItem.body.trim()}
                        onClick={() => void handleCopyCaption(selectedItem)}
                        title="Salin seluruh isi caption siap tempel ke Instagram / TikTok / Facebook"
                        className={`inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors disabled:opacity-50 whitespace-nowrap ${
                          copiedId === selectedItem.id
                            ? 'text-[#14634F] bg-[#E6F4F0] border-[#1A7A62]/45'
                            : 'text-[#162A47] bg-white hover:bg-[#FAF6F0] border-[#DDD4C7]'
                        }`}
                      >
                        {copiedId === selectedItem.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#1A7A62]" />
                            <span>Tersalin!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-[#475569]" />
                            <span>Copy Caption</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={
                          isPolishingThis ||
                          polishingCaptionId !== null ||
                          !selectedItem.body.trim()
                        }
                        onClick={() => void handlePolishInstagramCaption(selectedItem)}
                        title={`Ubah menjadi Caption IG siap tayang sesuai Brand Brain "${selectedItemBrand.brandName}" (Hook, Save/Share, Diskusi & SEO Hashtag) tanpa mengubah gambar slide`}
                        className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md transition-colors disabled:opacity-55 whitespace-nowrap"
                      >
                        {isPolishingThis ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Merapikan Caption...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3 h-3 text-[#5EEAD4]" />
                            <span>Rapikan jadi Caption IG</span>
                          </>
                        )}
                      </button>
                      {hasBackup && (
                        <button
                          type="button"
                          onClick={() => handleUndoPolishedCaption(selectedItem)}
                          title="Kembalikan isi naskah sebelum dirapikan"
                          className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#475569] hover:text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md transition-colors whitespace-nowrap"
                        >
                          <Undo2 className="w-3 h-3" />
                          <span>Undo</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    id="q-edit-body"
                    rows={7}
                    value={selectedItem.body}
                    onChange={(e) =>
                      onUpdateItem({
                        ...selectedItem,
                        body: e.target.value,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed font-sans"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#64748B] leading-relaxed">
                      {hasSlideDraftMarkers
                        ? hasSavedCarousel
                          ? 'Gambar slide carousel sudah tersimpan. Klik "Rapikan jadi Caption IG" agar caption bersih & sesuai Brand Brain akun ini.'
                          : 'Tip: Simpan & buat URL gambar slide carousel dulu di Studio Visual di atas, lalu klik "Rapikan jadi Caption IG".'
                        : `Gaya bahasa, CTA interaksi, & SEO hashtag otomatis mengacu ke Brand Brain ${selectedItemBrand.brandName}.`}
                    </span>
                    <span
                      className={`font-mono tabular-nums whitespace-nowrap shrink-0 ${
                        selectedItem.body.length > 2200
                          ? 'text-[#B91C1C] font-semibold'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {selectedItem.body.length.toLocaleString('id-ID')} / 2.200 karakter IG
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Instagram Photo Tags, Caption Mentions & Collaborators */}
            <InstagramTagCollabPanel
              item={selectedItem}
              onChangeTags={(nextTags) =>
                onUpdateItem({
                  ...selectedItem,
                  instagramUserTags: nextTags.length > 0 ? nextTags : undefined,
                  updatedAt: new Date().toISOString(),
                })
              }
              onChangeCollaborators={(nextCollabs) =>
                onUpdateItem({
                  ...selectedItem,
                  instagramCollaborators: nextCollabs.length > 0 ? nextCollabs : undefined,
                  updatedAt: new Date().toISOString(),
                })
              }
              onInsertMentionsToCaption={(handles) => {
                if (handles.length === 0) return;
                const mentionLine = handles.map((h) => `@${h}`).join(' ');
                const trimmed = selectedItem.body.trimEnd();
                const nextBody = trimmed ? `${trimmed}\n\nKolaborasi & tag: ${mentionLine}` : mentionLine;
                onUpdateItem({
                  ...selectedItem,
                  body: nextBody,
                  updatedAt: new Date().toISOString(),
                });
                onNotify(`Menyisipkan ${handles.length} @mention ke caption.`);
              }}
            />

            {/* Video Reels & TikTok Direct Upload Studio + Lead CTA Helper */}
            <Suspense fallback={<QueueSubPanelFallback label="Video Reels Studio" />}>
            <VideoReelsStudioPanel
              activeBrand={selectedItemBrand}
              item={selectedItem}
              onAttachVideo={({ videoUrl, videoDurationSec }) =>
                onUpdateItem({
                  ...selectedItem,
                  mediaType: 'video',
                  videoUrl,
                  videoDurationSec: videoDurationSec ?? selectedItem.videoDurationSec,
                  publishTargets: resolveVideoPublishTargets(selectedItem),
                  autoPublishError: undefined,
                  updatedAt: new Date().toISOString(),
                })
              }
              onRemoveVideo={() =>
                onUpdateItem({
                  ...selectedItem,
                  mediaType:
                    selectedItem.carouselImageUrls && selectedItem.carouselImageUrls.length > 1
                      ? 'carousel'
                      : 'image',
                  videoUrl: undefined,
                  videoDurationSec: undefined,
                  updatedAt: new Date().toISOString(),
                })
              }
              onChangePublishTargets={(targets: VideoPublishTarget[]) =>
                onUpdateItem({
                  ...selectedItem,
                  publishTargets: targets,
                  updatedAt: new Date().toISOString(),
                })
              }
              onChangeTikTokCaption={(caption: string) =>
                onUpdateItem({
                  ...selectedItem,
                  tiktokCaption: caption.trim() ? caption : undefined,
                  updatedAt: new Date().toISOString(),
                })
              }
              onChangeLeadCtaKeyword={(keyword) =>
                onUpdateItem({
                  ...selectedItem,
                  leadCtaKeyword: keyword.trim() ? keyword : undefined,
                  updatedAt: new Date().toISOString(),
                })
              }
              onInsertLeadCtaToCaption={(ctaText, keyword) => {
                const trimmed = selectedItem.body.trimEnd();
                const nextBody = trimmed ? `${trimmed}\n\n${ctaText}` : ctaText;
                onUpdateItem({
                  ...selectedItem,
                  body: nextBody,
                  leadCtaKeyword: keyword,
                  updatedAt: new Date().toISOString(),
                });
                onNotify(`CTA komentar "${keyword}" disisipkan ke caption!`);
              }}
              onApplyReelsLeadCopy={(result: ReelsLeadCopyOutput) => {
                onUpdateItem({
                  ...selectedItem,
                  body: result.instagramCaption,
                  tiktokCaption: result.tiktokCaption,
                  leadCtaKeyword: result.recommendedKeyword,
                  publishTargets: ['instagram_reels', 'tiktok'],
                  revisionCount: selectedItem.revisionCount + 1,
                  updatedAt: new Date().toISOString(),
                });
                onNotify(
                  `Caption Instagram Reels & TikTok diterapkan sekaligus (keyword "${result.recommendedKeyword}")!`
                );
              }}
              onNotify={onNotify}
            />
            </Suspense>
          </div>
        )}

        {/* Monthly Editorial Calendar Grid OR Queue Data Table */}
        {queueDisplayMode === 'calendar' ? (
          <QueueCalendarGrid
            items={calendarItems}
            brands={brands}
            activeBrand={activeBrand}
            selectedId={selectedId}
            canEdit={canEdit}
            brandFilter={brandFilter}
            brandOptions={queueBrandOptions}
            onBrandFilterChange={setBrandFilter}
            onSelectItem={(itemId) => openItemEditor(itemId, false)}
            onRescheduleItem={handleRescheduleItem}
            onAddForDate={(dateYmd) => handleAddManualItem(dateYmd)}
            onMarkPublished={(targetItem) => {
              onUpdateItem({
                ...targetItem,
                status: 'Published',
                updatedAt: new Date().toISOString(),
              });
              onNotify(`"${targetItem.title}" ditandai sebagai Published.`);
            }}
          />
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <div className="w-10 h-1.5 rounded-full bg-[#E87D1E] mx-auto mb-3" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#162A47]">
              Content Queue Masih Kosong
            </h2>
            <p className="text-sm text-[#475569] max-w-md mx-auto">
              Jalankan One-Click Campaign Generator, SEO Studio, Buat dari Berita, atau buat entri manual di atas.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Vertical Card List (Zero Horizontal Scroll) */}
            <div className="lg:hidden divide-y divide-[#E6DFD5]">
              <div className="px-4 py-2.5 bg-[#F7F3EC] border-b border-[#E6DFD5] space-y-2 text-xs text-[#475569]">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 font-semibold cursor-pointer min-h-[32px]">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua konten"
                      checked={
                        filteredItems.length > 0 &&
                        filteredItems.every((it) => selectedBulkIds.includes(it.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedBulkIds(filteredItems.map((it) => it.id));
                        } else {
                          setSelectedBulkIds([]);
                          setConfirmBulkDelete(false);
                        }
                      }}
                      className="w-4 h-4 accent-[#162A47] cursor-pointer"
                    />
                    <span>
                      Pilih semua ({filteredItems.length}
                      {hasActiveTableFilter ? `/${items.length}` : ''})
                    </span>
                  </label>
                  {hasActiveTableFilter ? (
                    <button
                      type="button"
                      onClick={handleResetTableFilters}
                      className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#DF5B42] bg-white border border-[#F5C6BD] rounded-md"
                    >
                      <X className="w-3 h-3" />
                      <span>Reset Filter</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#64748B]">Ketuk judul untuk edit</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={channelFilter}
                    onChange={(e) => setChannelFilter(e.target.value)}
                    aria-label="Filter kanal pada daftar konten"
                    className={`h-8 px-2 text-[11px] font-semibold rounded-md border focus:outline-none focus:border-[#E87D1E] ${
                      channelFilter !== 'All'
                        ? 'bg-[#162A47] text-white border-[#162A47]'
                        : 'bg-white text-[#162A47] border-[#D8CFC2]'
                    }`}
                  >
                    {channels.map((ch) => (
                      <option key={ch} value={ch} className="bg-white text-[#162A47]">
                        {ch === 'All'
                          ? `Kanal: Semua (${items.length})`
                          : `${ch} (${channelCounts[ch] ?? 0})`}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as StatusFilterOption)}
                    aria-label="Filter status pada daftar konten"
                    className={`h-8 px-2 text-[11px] font-semibold rounded-md border focus:outline-none focus:border-[#E87D1E] ${
                      statusFilter !== 'All'
                        ? statusFilter === 'Published'
                          ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                          : 'bg-[#E87D1E] text-white border-[#E87D1E]'
                        : 'bg-white text-[#162A47] border-[#D8CFC2]'
                    }`}
                  >
                    {STATUS_FILTERS.map((st) => (
                      <option key={st.id} value={st.id} className="bg-white text-[#162A47]">
                        Status: {st.label} ({counts[st.id]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredItems.length === 0 && (
                <div className="p-8 text-center space-y-2.5 bg-white">
                  <p className="text-sm font-semibold text-[#162A47]">
                    Tidak ada konten yang cocok dengan filter ini.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetTableFilters}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#223C62] rounded-lg"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Tampilkan Semua ({items.length})</span>
                  </button>
                </div>
              )}

              {visibleItems.map((item) => {
                const rowBrand =
                  brands.find((b) => b.brandName.toLowerCase() === item.brandName.toLowerCase()) ??
                  activeBrand;
                const instantAvoid = findMatchedAvoidWords(
                  `${item.title}\n${item.body}`,
                  rowBrand.toneOfVoice.avoidWords
                );
                const aiCheck = guardrailResults[item.id];
                const isBulkChecked = selectedBulkIds.includes(item.id);
                const visualMeta = resolveQueueRowVisualMeta(item, localDraftsById[item.id]);
                const rowBrandVisual = getBrandVisualIdentity(rowBrand);

                return (
                  <div
                    key={`mobile-${item.id}`}
                    className={`p-4 space-y-3 transition-colors ${
                      selectedId === item.id
                        ? 'bg-[#FEF3E7]/70'
                        : isBulkChecked
                          ? 'bg-[#EEF7F4]/60'
                          : 'bg-white'
                    }`}
                  >
                    {/* Card Top: Checkbox + Thumbnail + Title & Clean Metadata */}
                    <div className="flex items-start gap-2.5">
                      <label className="min-h-[36px] min-w-[28px] flex items-start pt-1 justify-center shrink-0 cursor-pointer">
                        <input
                          type="checkbox"
                          aria-label={`Pilih ${item.title}`}
                          checked={isBulkChecked}
                          onChange={(e) => {
                            setConfirmBulkDelete(false);
                            if (e.target.checked) {
                              setSelectedBulkIds((prev) =>
                                prev.includes(item.id) ? prev : [...prev, item.id]
                              );
                            } else {
                              setSelectedBulkIds((prev) => prev.filter((id) => id !== item.id));
                            }
                          }}
                          className="w-4 h-4 accent-[#162A47] cursor-pointer"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => openItemEditor(item.id, false)}
                        className="flex-1 min-w-0 text-left flex items-start gap-2.5"
                      >
                        <QueueRowCoverThumb
                          meta={visualMeta}
                          brandPrimaryColor={rowBrandVisual.primaryColor}
                          brandAccentColor={rowBrandVisual.accentColor}
                          size="md"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-sm font-bold text-[#162A47] leading-snug line-clamp-2">
                            {item.title}
                          </div>
                          <div className="text-xs text-[#64748B] leading-relaxed">
                            <span className="font-semibold text-[#162A47]">{item.channel}</span>
                            {' · '}
                            {item.brandName}
                            {' · '}
                            {item.contentType}
                            {item.approvalState && item.approvalState !== 'none' && (
                              <>
                                {' · '}
                                <span
                                  className={
                                    item.approvalState === 'approved'
                                      ? 'text-[#1A7A62] font-bold'
                                      : item.approvalState === 'changes_requested'
                                        ? 'text-[#DF5B42] font-bold'
                                        : 'text-[#D26D14] font-semibold'
                                  }
                                >
                                  {item.approvalState === 'approved'
                                    ? 'ACC Klien'
                                    : item.approvalState === 'changes_requested'
                                      ? 'Revisi Klien'
                                      : 'Menunggu Review'}
                                </span>
                              </>
                            )}
                            {item.postPerformance && (
                              <>
                                {' · '}
                                <span
                                  title={item.postPerformance.autoEvaluatedReason || 'Log KPI FLSR'}
                                  className={
                                    item.postPerformance.status === 'winning'
                                      ? 'text-[#1A7A62] font-bold'
                                      : item.postPerformance.status === 'underperform'
                                        ? 'text-[#B91C1C] font-bold'
                                        : 'text-[#B45309] font-semibold'
                                  }
                                >
                                  {item.postPerformance.status === 'winning'
                                    ? 'Winning Content'
                                    : item.postPerformance.status === 'underperform'
                                      ? 'Underperform'
                                      : 'KPI Average'}
                                </span>
                              </>
                            )}
                            {item.status === 'Published' ? (
                              <>
                                {' · '}
                                <span
                                  title="Tanggal aktual konten berstatus Published / terkirim ke Webhook"
                                  className="text-[#1A7A62] font-bold"
                                >
                                  Terkirim
                                  {item.publishedAt ? ` ${formatShortDate(item.publishedAt)}` : ''}
                                </span>
                              </>
                            ) : item.autoPublishEnabled ? (
                              <>
                                {' · '}
                                <span
                                  title={
                                    item.cloudScheduleMessageId
                                      ? 'Jadwal Cloud Auto-Publish 24/7 AKTIF'
                                      : 'Auto-Publish Terjadwal AKTIF'
                                  }
                                  className="text-[#1A7A62] font-bold"
                                >
                                  {item.cloudScheduleMessageId ? 'Cloud' : 'Auto'}{' '}
                                  {formatShortScheduledWib(item.scheduledFor, item.scheduledTime) ||
                                    'Terjadwal'}
                                </span>
                              </>
                            ) : null}
                            {visualMeta.hasAttachedVisual ? (
                              <>
                                {' · '}
                                <span className="text-[#1A7A62] font-semibold">
                                  {item.videoUrl
                                    ? `Cover (${item.imageAspectRatio || '9:16'})`
                                    : visualMeta.isCarousel
                                      ? `Carousel ${visualMeta.slideCount} slide`
                                      : `Visual (${item.imageAspectRatio || '1:1'})`}
                                </span>
                              </>
                            ) : visualMeta.hasDraftWork ? (
                              <>
                                {' · '}
                                <span className="text-[#D26D14] font-semibold">
                                  {visualMeta.photoCount > 0
                                    ? `Draft Visual (${visualMeta.photoCount} foto)`
                                    : visualMeta.isCarousel
                                      ? `Draft Visual (${visualMeta.slideCount} slide)`
                                      : 'Draft Visual'}
                                </span>
                              </>
                            ) : null}
                            {aiCheck && (
                              <>
                                {' · '}
                                <span className={verdictStyle(aiCheck.verdict)}>
                                  Guardrail: {aiCheck.verdict}
                                </span>
                              </>
                            )}
                          </div>
                          {instantAvoid.length > 0 && (
                            <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#DF5B42]">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>Kata pantangan: {instantAvoid.join(', ')}</span>
                            </div>
                          )}
                        </div>
                      </button>
                    </div>

                    {/* Card Middle: Status + Schedule + Auto-Publish */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        aria-label={`Status untuk ${item.title}`}
                        disabled={!canEdit}
                        value={item.status}
                        onChange={(e) =>
                          handleRowStatusChange(item, e.target.value as QueueStatus)
                        }
                        className={`h-10 w-full px-2.5 text-xs bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none disabled:opacity-65 ${statusTextClass(
                          item.status
                        )}`}
                      >
                        <option value="Draft">Status: Draft</option>
                        <option value="In Production">Status: In Production</option>
                        <option value="Approved">Status: Approved</option>
                        <option value="Scheduled">Status: Scheduled</option>
                        <option value="Published">Status: Published</option>
                      </select>

                      <div className="flex items-center gap-1.5 min-w-0">
                        <input
                          type="datetime-local"
                          disabled={!canEdit}
                          aria-label={`Jadwal untuk ${item.title}`}
                          value={
                            /^\d{4}-\d{2}-\d{2}$/.test(item.scheduledFor.trim())
                              ? `${item.scheduledFor.trim()}T${normalizeScheduledTime(item.scheduledTime)}`
                              : item.scheduledFor
                          }
                          onChange={(e) => handleRowScheduleChange(item, e.target.value)}
                          className="h-10 flex-1 min-w-0 px-2 font-mono text-[11px] tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none disabled:opacity-65"
                        />
                        {canEdit && item.status !== 'Published' && (
                          <button
                            type="button"
                            disabled={cloudSyncingItemId === item.id}
                            onClick={() => handleRowToggleAutoPublish(item)}
                            aria-label="Aktifkan atau matikan Auto-Publish Terjadwal"
                            className={`inline-flex items-center justify-center gap-1 h-10 px-2.5 text-xs font-bold rounded-lg border shrink-0 transition-colors disabled:opacity-60 ${
                              item.autoPublishEnabled
                                ? 'bg-[#E6F4F0] text-[#1A7A62] border-[#1A7A62]/40'
                                : 'bg-white text-[#64748B] border-[#DDD4C7]'
                            }`}
                          >
                            {cloudSyncingItemId === item.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <CalendarClock className="w-4 h-4" />
                            )}
                            <span>
                              {item.autoPublishEnabled && item.cloudScheduleMessageId
                                ? 'Cloud'
                                : 'Auto'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Card Bottom: 3 Primary Actions + "Lainnya" Drawer Trigger */}
                    <div
                      className={`grid gap-1.5 pt-1 ${
                        canEdit ? 'grid-cols-4' : 'grid-cols-3'
                      }`}
                    >
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openItemEditor(item.id, true)}
                          className={`min-h-[40px] px-2 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                            visualMeta.hasAttachedVisual
                              ? 'bg-[#E6F4F0] text-[#1A7A62] border-[#1A7A62]/35'
                              : visualMeta.hasDraftWork
                                ? 'bg-[#FFF4E5] text-[#D26D14] border-[#E87D1E]/40'
                                : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7]'
                          }`}
                        >
                          <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>Visual</span>
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          disabled={sendingWebhookId === item.id}
                          onClick={() => handleSendSingleWebhook(item)}
                          className="min-h-[40px] px-2 rounded-lg border border-[#E87D1E]/40 bg-[#FFF7ED] text-[#D26D14] text-[11px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap disabled:opacity-50 transition-colors"
                        >
                          {sendingWebhookId === item.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <Send className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>Kirim</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPreviewItemId(item.id)}
                        className={`min-h-[40px] px-2 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                          item.approvalState === 'changes_requested'
                            ? 'bg-[#FEF2F0] text-[#DF5B42] border-[#DF5B42]/35'
                            : item.approvalState === 'approved'
                              ? 'bg-[#E6F4F0] text-[#1A7A62] border-[#1A7A62]/35'
                              : 'bg-white text-[#162A47] border-[#DDD4C7]'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5 shrink-0" />
                        <span>Preview</span>
                      </button>
                      {!canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(item.body);
                            setCopiedId(item.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="min-h-[40px] px-2 rounded-lg border border-[#DDD4C7] bg-white text-[#162A47] text-[11px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          {copiedId === item.id ? (
                            <Check className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{copiedId === item.id ? 'Disalin' : 'Salin'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActionMenuItemId(item.id)}
                        aria-label={`Menu aksi lainnya untuk ${item.title}`}
                        className="min-h-[40px] px-2 rounded-lg border border-[#162A47]/25 bg-[#162A47] text-white text-[11px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap transition-colors active:bg-[#0E1C31]"
                      >
                        <MoreVertical className="w-3.5 h-3.5 shrink-0" />
                        <span>Aksi</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Compact Table (3 Quick Icons + Overflow Menu — Never Clips Right) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full table-fixed text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F7F3EC] border-b border-[#E6DFD5] text-[#475569]">
                    <th className="py-3 pl-3.5 pr-1 w-10">
                      <input
                        type="checkbox"
                        aria-label="Pilih semua konten pada tabel"
                        checked={
                          filteredItems.length > 0 &&
                          filteredItems.every((it) => selectedBulkIds.includes(it.id))
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedBulkIds(filteredItems.map((it) => it.id));
                          } else {
                            setSelectedBulkIds([]);
                            setConfirmBulkDelete(false);
                          }
                        }}
                        className="w-4 h-4 accent-[#162A47] cursor-pointer align-middle"
                      />
                    </th>
                    <th className="py-2.5 px-2.5 font-semibold">
                      <div className="inline-flex items-center gap-2 min-w-0 max-w-full">
                        <span className="truncate">Judul, Metadata &amp; Guardrail</span>
                        {hasActiveTableFilter && (
                          <span className="font-mono text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] px-1.5 py-0.5 rounded tabular-nums shrink-0">
                            {filteredItems.length}/{items.length}
                          </span>
                        )}
                      </div>
                    </th>
                    <th className="py-2.5 px-2 font-semibold w-[142px] xl:w-[162px]">
                      <select
                        value={channelFilter}
                        onChange={(e) => setChannelFilter(e.target.value)}
                        aria-label="Filter tabel berdasarkan kanal"
                        title="Filter berdasarkan Kanal"
                        className={`h-7 w-full px-2 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer focus:outline-none focus:border-[#E87D1E] truncate ${
                          channelFilter !== 'All'
                            ? 'bg-[#162A47] text-white border-[#162A47]'
                            : 'bg-white text-[#162A47] border-[#D8CFC2] hover:border-[#B8AC9B]'
                        }`}
                      >
                        {channels.map((ch) => (
                          <option key={ch} value={ch} className="bg-white text-[#162A47]">
                            {ch === 'All'
                              ? `Kanal: Semua (${items.length})`
                              : `${ch} (${channelCounts[ch] ?? 0})`}
                          </option>
                        ))}
                      </select>
                    </th>
                    <th className="py-2.5 px-2 font-semibold w-[132px] xl:w-[144px]">
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as StatusFilterOption)}
                        aria-label="Filter tabel berdasarkan status"
                        title="Filter berdasarkan Status"
                        className={`h-7 w-full px-2 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer focus:outline-none focus:border-[#E87D1E] truncate ${
                          statusFilter !== 'All'
                            ? statusFilter === 'Published'
                              ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                              : 'bg-[#E87D1E] text-white border-[#E87D1E]'
                            : 'bg-white text-[#162A47] border-[#D8CFC2] hover:border-[#B8AC9B]'
                        }`}
                      >
                        {STATUS_FILTERS.map((st) => (
                          <option key={st.id} value={st.id} className="bg-white text-[#162A47]">
                            {st.id === 'All'
                              ? `Status: Semua (${counts.All})`
                              : `${st.label} (${counts[st.id]})`}
                          </option>
                        ))}
                      </select>
                    </th>
                    <th className="py-2.5 px-2 font-semibold whitespace-nowrap w-[214px] xl:w-[228px]">
                      <button
                        type="button"
                        onClick={() =>
                          setScheduleSort((prev) =>
                            prev === 'updated-desc'
                              ? 'schedule-asc'
                              : prev === 'schedule-asc'
                                ? 'schedule-desc'
                                : 'updated-desc'
                          )
                        }
                        title={
                          scheduleSort === 'schedule-asc'
                            ? 'Sedang urut: Jadwal Terdekat → Terjauh (klik untuk ubah ke Terbaru → Terlama)'
                            : scheduleSort === 'schedule-desc'
                              ? 'Sedang urut: Jadwal Terbaru → Terlama (klik untuk kembali ke default)'
                              : 'Klik untuk mengurutkan berdasarkan tanggal & jam tayang'
                        }
                        className={`inline-flex items-center gap-1.5 h-7 px-2 rounded-md border transition-colors ${
                          scheduleSort !== 'updated-desc'
                            ? 'bg-[#162A47] text-white border-[#162A47]'
                            : 'bg-white text-[#162A47] border-[#D8CFC2] hover:border-[#B8AC9B]'
                        }`}
                      >
                        <span>Jadwal Tayang</span>
                        {scheduleSort === 'schedule-asc' ? (
                          <ArrowUp className="w-3 h-3 text-[#F59E3F]" />
                        ) : scheduleSort === 'schedule-desc' ? (
                          <ArrowDown className="w-3 h-3 text-[#F59E3F]" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-[#64748B]" />
                        )}
                      </button>
                    </th>
                    <th className="py-2.5 pl-1.5 pr-3 font-semibold text-right whitespace-nowrap w-[148px] xl:w-[154px]">
                      {hasActiveTableFilter ? (
                        <button
                          type="button"
                          onClick={handleResetTableFilters}
                          className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#DF5B42] bg-white hover:bg-[#FEF2F0] border border-[#F5C6BD] rounded-md transition-colors"
                          title="Reset semua filter tabel"
                        >
                          <X className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                      ) : (
                        <span>Aksi</span>
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD5]">
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 px-6 text-center bg-white">
                        <p className="text-sm font-semibold text-[#162A47]">
                          Tidak ada konten yang cocok dengan kombinasi filter saat ini.
                        </p>
                        <p className="text-xs text-[#64748B] mt-1">
                          Ubah dropdown <strong>Kanal</strong> / <strong>Status</strong> di atas, atau reset untuk melihat semua konten.
                        </p>
                        <button
                          type="button"
                          onClick={handleResetTableFilters}
                          className="mt-3 inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#223C62] rounded-lg"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reset Semua Filter ({items.length})</span>
                        </button>
                      </td>
                    </tr>
                  )}
                  {visibleItems.map((item) => {
                    const rowBrand =
                      brands.find(
                        (b) => b.brandName.toLowerCase() === item.brandName.toLowerCase()
                      ) ?? activeBrand;
                    const instantAvoid = findMatchedAvoidWords(
                      `${item.title}\n${item.body}`,
                      rowBrand.toneOfVoice.avoidWords
                    );
                    const aiCheck = guardrailResults[item.id];
                    const isBulkChecked = selectedBulkIds.includes(item.id);
                    const visualMeta = resolveQueueRowVisualMeta(item, localDraftsById[item.id]);
                    const rowBrandVisual = getBrandVisualIdentity(rowBrand);
                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors hover:bg-[#FAF6F0]/80 ${
                          selectedId === item.id
                            ? 'bg-[#FEF3E7]/70'
                            : isBulkChecked
                              ? 'bg-[#EEF7F4]/60'
                              : ''
                        }`}
                      >
                        <td className="py-3 pl-3.5 pr-1 align-middle">
                          <input
                            type="checkbox"
                            aria-label={`Pilih ${item.title}`}
                            checked={isBulkChecked}
                            onChange={(e) => {
                              setConfirmBulkDelete(false);
                              if (e.target.checked) {
                                setSelectedBulkIds((prev) =>
                                  prev.includes(item.id) ? prev : [...prev, item.id]
                                );
                              } else {
                                setSelectedBulkIds((prev) => prev.filter((id) => id !== item.id));
                              }
                            }}
                            className="w-4 h-4 accent-[#162A47] cursor-pointer align-middle"
                          />
                        </td>
                        <td className="py-3 px-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => openItemEditor(item.id, false)}
                            className="w-full text-left group flex items-start gap-2.5"
                          >
                            <QueueRowCoverThumb
                              meta={visualMeta}
                              brandPrimaryColor={rowBrandVisual.primaryColor}
                              brandAccentColor={rowBrandVisual.accentColor}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-bold text-[#162A47] group-hover:text-[#D26D14] truncate">
                                {item.title}
                              </div>
                              <div className="text-xs text-[#64748B] mt-0.5 truncate">
                                {item.brandName} · {item.contentType} · Revisi {item.revisionCount}
                                {item.approvalState && item.approvalState !== 'none' && (
                                  <>
                                    {' '}
                                    ·{' '}
                                    <span
                                      className={
                                        item.approvalState === 'approved'
                                          ? 'text-[#1A7A62] font-bold'
                                          : item.approvalState === 'changes_requested'
                                            ? 'text-[#DF5B42] font-bold'
                                            : 'text-[#D26D14] font-semibold'
                                      }
                                    >
                                      {item.approvalState === 'approved'
                                        ? 'ACC Klien'
                                        : item.approvalState === 'changes_requested'
                                          ? 'Revisi Klien'
                                          : 'Menunggu Review'}
                                    </span>
                                  </>
                                )}
                                {item.status === 'Published' ? (
                                  <>
                                    {' '}
                                    ·{' '}
                                    <span
                                      title="Tanggal aktual konten berstatus Published / terkirim ke Webhook"
                                      className="text-[#1A7A62] font-bold"
                                    >
                                      Terkirim
                                      {item.publishedAt
                                        ? ` ${formatShortDate(item.publishedAt)}`
                                        : ''}
                                    </span>
                                  </>
                                ) : item.autoPublishEnabled ? (
                                  <>
                                    {' '}
                                    ·{' '}
                                    <span
                                      title={
                                        item.cloudScheduleMessageId
                                          ? 'Jadwal Cloud Auto-Publish 24/7 AKTIF — akan tayang otomatis sesuai waktu WIB'
                                          : 'Auto-Publish Terjadwal AKTIF sesuai waktu WIB'
                                      }
                                      className="text-[#1A7A62] font-bold"
                                    >
                                      {item.cloudScheduleMessageId ? 'Cloud' : 'Auto'}{' '}
                                      {formatShortScheduledWib(
                                        item.scheduledFor,
                                        item.scheduledTime
                                      ) || 'Terjadwal'}
                                    </span>
                                  </>
                                ) : null}
                                {item.videoUrl && (() => {
                                  const targets = resolveVideoPublishTargets(item);
                                  const targetLabel =
                                    targets.includes('instagram_reels') &&
                                    targets.includes('tiktok')
                                      ? 'Reels + TikTok'
                                      : targets.includes('tiktok')
                                        ? 'TikTok'
                                        : 'Reels';
                                  const dur = formatVideoDuration(item.videoDurationSec);
                                  return (
                                    <>
                                      {' '}
                                      ·{' '}
                                      <span className="text-[#D26D14] font-bold">
                                        Video {targetLabel}
                                        {dur ? ` (${dur})` : ''}
                                      </span>
                                    </>
                                  );
                                })()}
                                {visualMeta.hasAttachedVisual ? (
                                  <>
                                    {' '}
                                    ·{' '}
                                    <span className="text-[#1A7A62] font-semibold">
                                      {item.videoUrl
                                        ? `Cover (${item.imageAspectRatio || '9:16'})`
                                        : visualMeta.isCarousel
                                          ? `Carousel (${visualMeta.slideCount} slide · ${item.imageAspectRatio || '4:5'})`
                                          : `Visual (${item.imageAspectRatio || '1:1'})`}
                                    </span>
                                  </>
                                ) : visualMeta.hasDraftWork ? (
                                  <>
                                    {' '}
                                    ·{' '}
                                    <span className="text-[#D26D14] font-semibold">
                                      {visualMeta.photoCount > 0
                                        ? `Draft Visual (${visualMeta.photoCount} foto)`
                                        : visualMeta.isCarousel
                                          ? `Draft Visual (${visualMeta.slideCount} slide)`
                                          : 'Draft Visual'}
                                    </span>
                                  </>
                                ) : null}
                                {item.leadCtaKeyword && (
                                  <>
                                    {' '}
                                    ·{' '}
                                    <span className="text-[#162A47] font-semibold">
                                      Lead: &quot;{item.leadCtaKeyword}&quot;
                                    </span>
                                  </>
                                )}
                                {((item.instagramUserTags && item.instagramUserTags.length > 0) ||
                                  (item.instagramCollaborators &&
                                    item.instagramCollaborators.length > 0)) && (
                                  <>
                                    {' '}
                                    ·{' '}
                                    <span className="text-[#D26D14] font-semibold">
                                      {[
                                        item.instagramUserTags && item.instagramUserTags.length > 0
                                          ? `${item.instagramUserTags.length} Tag`
                                          : '',
                                        item.instagramCollaborators &&
                                        item.instagramCollaborators.length > 0
                                          ? `${item.instagramCollaborators.length} Collab`
                                          : '',
                                      ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </span>
                                  </>
                                )}
                                {aiCheck && (
                                  <>
                                    {' '}
                                    ·{' '}
                                    <span className={verdictStyle(aiCheck.verdict)}>
                                      Guardrail: {aiCheck.verdict}
                                    </span>
                                  </>
                                )}
                              </div>
                              {instantAvoid.length > 0 && (
                                <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#DF5B42] mt-1">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    Kata pantangan terdeteksi: {instantAvoid.join(', ')}
                                  </span>
                                </div>
                              )}
                            </div>
                          </button>
                        </td>

                        <td
                          className="py-3 px-2 text-[#162A47] font-semibold truncate"
                          title={item.channel}
                        >
                          {item.channel}
                        </td>

                        <td className="py-3 px-2">
                          <select
                            aria-label={`Status untuk ${item.title}`}
                            disabled={!canEdit}
                            value={item.status}
                            onChange={(e) =>
                              handleRowStatusChange(item, e.target.value as QueueStatus)
                            }
                            className={`h-8 w-full px-1.5 text-xs bg-white border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none disabled:opacity-65 disabled:cursor-not-allowed ${statusTextClass(
                              item.status
                            )}`}
                          >
                            <option value="Draft">Draft</option>
                            <option value="In Production">In Production</option>
                            <option value="Approved">Approved</option>
                            <option value="Scheduled">Scheduled</option>
                            <option value="Published">Published</option>
                          </select>
                        </td>

                        <td className="py-3 px-2 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <input
                              type="datetime-local"
                              disabled={!canEdit}
                              aria-label={`Jadwal untuk ${item.title}`}
                              value={
                                /^\d{4}-\d{2}-\d{2}$/.test(item.scheduledFor.trim())
                                  ? `${item.scheduledFor.trim()}T${normalizeScheduledTime(item.scheduledTime)}`
                                  : item.scheduledFor
                              }
                              onChange={(e) => handleRowScheduleChange(item, e.target.value)}
                              className="h-8 w-[150px] xl:w-[162px] px-1.5 font-mono text-[11px] tabular-nums text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none disabled:opacity-65 disabled:cursor-not-allowed"
                            />
                            {canEdit && item.status !== 'Published' && (
                              <button
                                type="button"
                                disabled={cloudSyncingItemId === item.id}
                                onClick={() => handleRowToggleAutoPublish(item)}
                                title={
                                  item.autoPublishEnabled
                                    ? item.cloudScheduleMessageId
                                      ? `Cloud Auto-Publish 24/7 AKTIF (${formatShortScheduledWib(item.scheduledFor, item.scheduledTime)}) — klik untuk matikan`
                                      : `Auto-Publish Terjadwal AKTIF (${formatShortScheduledWib(item.scheduledFor, item.scheduledTime)}) — klik untuk matikan`
                                    : 'Aktifkan Auto-Publish Terjadwal (WIB)'
                                }
                                className={`inline-flex items-center gap-1 h-8 px-2 text-[11px] font-bold rounded-md border transition-colors disabled:opacity-60 ${
                                  item.autoPublishEnabled
                                    ? 'bg-[#E6F4F0] text-[#1A7A62] border-[#1A7A62]/40 hover:bg-[#D5ECE6]'
                                    : 'bg-white text-[#94A3B8] border-[#E6DFD5] hover:text-[#162A47] hover:bg-[#FAF6F0]'
                                }`}
                              >
                                {cloudSyncingItemId === item.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CalendarClock className="w-3.5 h-3.5" />
                                )}
                                {item.autoPublishEnabled && (
                                  <span>{item.cloudScheduleMessageId ? 'Cloud' : 'Auto'}</span>
                                )}
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="py-3 pl-1.5 pr-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openItemEditor(item.id, true)}
                                title={
                                  visualMeta.hasAttachedVisual
                                    ? 'Edit Poster / Carousel Visual (Sudah Terlampir)'
                                    : visualMeta.hasDraftWork
                                      ? 'Lanjutkan Draft Visual / Lampirkan ke Queue'
                                      : 'Buka Visual Studio'
                                }
                                aria-label="Buka Visual Studio untuk konten ini"
                                className={`p-1.5 rounded-md transition-colors ${
                                  visualMeta.hasAttachedVisual
                                    ? 'text-[#1A7A62] bg-[#E6F4F0]/80 hover:bg-[#D5ECE6]'
                                    : visualMeta.hasDraftWork
                                      ? 'text-[#D26D14] bg-[#FFF4E5] hover:bg-[#FFE6C7]'
                                      : 'text-[#475569] hover:text-[#D26D14] hover:bg-[#FEF3E7]'
                                }`}
                              >
                                <ImageIcon className="w-4 h-4" />
                              </button>
                            )}
                            {canEdit && (
                              <button
                                type="button"
                                disabled={sendingWebhookId === item.id}
                                onClick={() => handleSendSingleWebhook(item)}
                                title={(() => {
                                  const target = resolveWebhookTargetForBrand(
                                    undefined,
                                    item.brandName
                                  );
                                  return target.url
                                    ? `Kirim SEKARANG ke Webhook [${item.brandName}] (${target.provider}) — langsung tayang tanpa menunggu jadwal`
                                    : `Atur URL Webhook untuk ${item.brandName}`;
                                })()}
                                aria-label="Kirim item langsung sekarang ke Webhook"
                                className="p-1.5 text-[#D26D14] hover:bg-[#FEF3E7] rounded-md transition-colors"
                              >
                                {sendingWebhookId === item.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Send className="w-4 h-4" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setPreviewItemId(item.id)}
                              title="Pratinjau HP & Review Klien"
                              aria-label="Pratinjau tampilan HP dan review klien"
                              className={`p-1.5 rounded-md transition-colors ${
                                item.approvalState === 'changes_requested'
                                  ? 'text-[#DF5B42] bg-[#FEF2F0] hover:bg-[#FDE4DF]'
                                  : item.approvalState === 'approved'
                                    ? 'text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6]'
                                    : 'text-[#162A47] hover:bg-[#EEF7F4]'
                              }`}
                            >
                              <Smartphone className="w-4 h-4" />
                            </button>
                            <a
                              href={getMicroToolUrlForItem(item)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                if (!canEcosystemBridge) {
                                  e.preventDefault();
                                  handleLockedEcosystemBridge();
                                }
                              }}
                              title={
                                canEcosystemBridge
                                  ? 'Jadikan Micro-Tool di obee Business Machine (Tab Tool & Canvas)'
                                  : 'Micro-Tool Bridge tersedia mulai paket Pro — klik untuk upgrade'
                              }
                              aria-label={`Jadikan ${item.title} Micro-Tool`}
                              className={`p-1.5 rounded-md transition-colors ${
                                canEcosystemBridge
                                  ? 'text-[#4F46E5] hover:bg-[#EEF2FF]'
                                  : 'text-[#D97706] hover:bg-[#FEF3E7]'
                              }`}
                            >
                              {canEcosystemBridge ? (
                                <Wrench className="w-4 h-4" />
                              ) : (
                                <Lock className="w-4 h-4" />
                              )}
                            </a>
                            <button
                              type="button"
                              onClick={() => setActionMenuItemId(item.id)}
                              title="Aksi lainnya (Edit, Teleprompter, Repurpose, Guardrail, SEO, Hapus)"
                              aria-label={`Buka semua aksi untuk ${item.title}`}
                              className="inline-flex items-center justify-center p-1.5 text-[#162A47] bg-[#F7F3EC] hover:bg-[#EBE2D7] border border-[#DDD4C7] rounded-md transition-colors"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredItems.length > QUEUE_PAGE_SIZE && (
              <div className="px-4 py-3 bg-[#FAF6F0] border-t border-[#E6DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <span className="text-[#475569] tabular-nums">
                  Menampilkan <strong className="font-mono text-[#162A47]">{visibleItems.length}</strong> dari{' '}
                  <strong className="font-mono text-[#162A47]">{filteredItems.length}</strong> konten
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {remainingCount > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleLimit((prev) =>
                            Math.min(filteredItems.length, prev + QUEUE_PAGE_SIZE)
                          )
                        }
                        className="inline-flex items-center justify-center h-8 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg transition-colors whitespace-nowrap"
                      >
                        Muat {Math.min(QUEUE_PAGE_SIZE, remainingCount)} Berikutnya
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleLimit(filteredItems.length)}
                        className="inline-flex items-center justify-center h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap tabular-nums"
                      >
                        Tampilkan Semua ({filteredItems.length})
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(QUEUE_PAGE_SIZE)}
                      className="inline-flex items-center justify-center h-8 px-3 text-xs font-semibold text-[#475569] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap"
                    >
                      Ringkas ke {QUEUE_PAGE_SIZE} Teratas
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
          </>
        )}
      </section>

      {teleprompterItem && (() => {
        const baseList = filteredItems.some((it) => it.id === teleprompterItem.id)
          ? filteredItems
          : [teleprompterItem, ...filteredItems];
        const teleprompterPlaylist = baseList.slice(0, 30).map((it) => ({
          id: it.id,
          title: it.title,
          subtitle: `${it.brandName} · ${it.channel}`,
          status: it.status,
        }));

        return (
          <Suspense fallback={<QueueSubPanelFallback label="Teleprompter Studio" />}>
            <TeleprompterModal
              title={teleprompterItem.title}
              subtitle={`${teleprompterItem.brandName} · ${teleprompterItem.channel}`}
              scriptText={teleprompterItem.body}
              brand={
                brands.find(
                  (b) => b.brandName.toLowerCase() === teleprompterItem.brandName.toLowerCase()
                ) ?? activeBrand
              }
              initialTab={teleprompterInitialTab}
              activeScriptId={teleprompterItem.id}
              playlistItems={teleprompterPlaylist}
              onSelectPlaylistItem={(nextId) => {
                const found = items.find((it) => it.id === nextId);
                if (found) {
                  setTeleprompterItem(found);
                }
              }}
              onSaveScript={(updatedScript) => {
                const updated: ContentQueueItem = {
                  ...teleprompterItem,
                  body: updatedScript,
                  revisionCount: teleprompterItem.revisionCount + 1,
                  updatedAt: new Date().toISOString(),
                };
                onUpdateItem(updated);
                setTeleprompterItem(updated);
                onNotify('Perubahan naskah dari Teleprompter otomatis tersimpan ke Content Queue.');
              }}
              onClose={() => setTeleprompterItem(null)}
            />
          </Suspense>
        );
      })()}

      {repurposeItem && (
        <RepurposeModal
          brand={
            brands.find(
              (b) =>
                b.brandName.trim() === resolveCanonicalActiveBrandName(repurposeItem.brandName)
            ) ?? activeBrand
          }
          sourceItem={repurposeItem}
          onAddItemsToQueue={(newItems) => {
            onAddItems(newItems);
          }}
          onClose={() => setRepurposeItem(null)}
          onNotify={onNotify}
        />
      )}

      {briefModalOpen && (
        <ProductionBriefModal
          allItems={items}
          filteredItems={filteredItems}
          activeFilterSummary={[
            STATUS_FILTERS.find((s) => s.id === statusFilter)?.label || 'Semua',
            brandFilter === 'All'
              ? 'Semua Klien'
              : brandFilter === ARCHIVED_BRAND_FILTER
                ? 'Arsip / Brand Dihapus'
                : brandFilter,
            channelFilter === 'All' ? 'Semua Kanal' : channelFilter,
          ].join(' · ')}
          onMarkItemsInProduction={(ids) => {
            const idSet = new Set(ids);
            const nowIso = new Date().toISOString();
            items.forEach((it) => {
              if (idSet.has(it.id) && it.status === 'Draft') {
                onUpdateItem({ ...it, status: 'In Production', updatedAt: nowIso });
              }
            });
          }}
          onClose={() => setBriefModalOpen(false)}
          onNotify={onNotify}
        />
      )}

      {previewItemId && (() => {
        const previewTarget = items.find((it) => it.id === previewItemId);
        if (!previewTarget) return null;
        const previewBrand =
          brands.find(
            (b) =>
              b.brandName.trim() === resolveCanonicalActiveBrandName(previewTarget.brandName)
          ) ?? activeBrand;
        return (
          <SocialFeedPreviewModal
            item={previewTarget}
            brand={previewBrand}
            canEdit={canEdit}
            onSubmitReview={
              onSubmitItemReview
                ? (id, review) => {
                    onSubmitItemReview(id, review);
                    onNotify(
                      review.approvalState === 'approved'
                        ? 'Konten disetujui (ACC) & tersimpan ke Cloud!'
                        : review.approvalState === 'changes_requested'
                          ? 'Catatan revisi klien berhasil disimpan!'
                          : 'Status review konten diperbarui.'
                    );
                  }
                : undefined
            }
            onCopyWhatsAppPackage={(target) => handleCopyWhatsAppReview([target])}
            onClose={() => setPreviewItemId(null)}
          />
        );
      })()}

      {bulkScheduleOpen && canEdit && (() => {
        const selectedSet = new Set(selectedBulkIds);
        const targets = filteredItems.filter((it) => selectedSet.has(it.id));
        if (targets.length === 0) return null;
        return (
          <BulkAutoScheduleModal
            items={targets}
            onApply={(updated) => {
              if (onBulkUpdateItems) {
                onBulkUpdateItems(updated);
              } else {
                updated.forEach((it) => onUpdateItem(it));
              }
              setBulkScheduleOpen(false);
              setSelectedBulkIds([]);
              onNotify(`${updated.length} konten berhasil dijadwalkan otomatis (WIB)!`);

              if (cloudScheduleMode.configured) {
                const maxWindowMs = (cloudScheduleMode.maxDelayDays || 7) * 86_400_000;
                const nowTime = Date.now();
                void (async () => {
                  let cloudSynced = 0;
                  for (const item of updated) {
                    if (!item.autoPublishEnabled || item.status === 'Published') continue;
                    const resolved = resolveWebhookTargetForBrand(undefined, item.brandName);
                    const isIg = item.channel.toLowerCase().includes('instagram');
                    const hasVisual = Boolean(
                      item.imageUrl?.trim() ||
                        item.videoUrl?.trim() ||
                        (Array.isArray(item.carouselImageUrls) &&
                          item.carouselImageUrls.length > 0)
                    );
                    const info = buildScheduledWibInfo(item.scheduledFor, item.scheduledTime);
                    if (
                      !resolved.url ||
                      (resolved.authHeader !== 'none' && !resolved.authToken) ||
                      (isIg && !hasVisual) ||
                      !info ||
                      info.ms <= nowTime + 30_000 ||
                      info.ms > nowTime + maxWindowMs
                    ) {
                      continue;
                    }
                    try {
                      const res = await requestCloudWebhookSchedule({
                        webhookUrl: resolved.url,
                        provider: resolved.provider,
                        authHeader: resolved.authHeader,
                        authToken: resolved.authToken,
                        brandName: resolved.brandName,
                        accountTag: resolved.accountTag || undefined,
                        items: [item],
                        scheduledAtIso: info.isoWib,
                        previousMessageId: item.cloudScheduleMessageId || undefined,
                      });
                      onUpdateItem({
                        ...item,
                        cloudScheduleMessageId: res.data.messageId,
                        cloudScheduleAtIso: res.data.scheduledAtIso,
                        autoPublishError: undefined,
                        updatedAt: new Date().toISOString(),
                      });
                      cloudSynced += 1;
                    } catch {
                      // keep browser fallback on individual failure
                    }
                  }
                  if (cloudSynced > 0) {
                    onNotify(
                      `${cloudSynced} dari ${updated.length} jadwal otomatis aktif di Cloud 24/7 (Upstash QStash)!`
                    );
                  }
                })();
              }
            }}
            onClose={() => setBulkScheduleOpen(false)}
          />
        );
      })()}

      {bulkTransferOpen && canEdit && (() => {
        const selectedSet = new Set(selectedBulkIds);
        const visibleTargets = filteredItems.filter((it) => selectedSet.has(it.id));
        const targets =
          visibleTargets.length > 0
            ? visibleTargets
            : items.filter((it) => selectedSet.has(it.id));
        if (targets.length === 0) return null;

        const allowedSet =
          allowedBrandNames && allowedBrandNames.length > 0
            ? new Set(allowedBrandNames.map((n) => n.trim().toLowerCase()))
            : null;
        const availableTargetBrands = allowedSet
          ? brands.filter((b) => allowedSet.has(b.brandName.trim().toLowerCase()))
          : brands;
        const modalBrands = availableTargetBrands.length > 0 ? availableTargetBrands : brands;

        const handleBulkTransferConfirm = (options: BulkTransferBrandOptions) => {
          const transformed = targets.map((item, idx) =>
            transformQueueItemForBrandTransfer(item, idx, brands, options)
          );

          if (options.mode === 'move') {
            if (onBulkUpdateItems) {
              onBulkUpdateItems(transformed);
            } else {
              transformed.forEach((it) => onUpdateItem(it));
            }
            // Keep IndexedDB local visual cache consistent with moved items
            transformed.forEach((it) => {
              if (options.clearOldVisuals) {
                if (it.visualDraft) {
                  void saveLocalVisualDraft(it.id, it.visualDraft, { coverThumbDataUrl: '' });
                } else {
                  void clearLocalVisualDraft(it.id);
                }
              } else if (options.replaceBrandMentions && it.visualDraft) {
                void saveLocalVisualDraft(it.id, it.visualDraft);
              }
            });
            if (
              selectedId &&
              targets.some((it) => it.id === selectedId) &&
              !options.switchToTargetBrand &&
              brandFilter !== 'All' &&
              brandFilter.toLowerCase() !== options.targetBrand.brandName.toLowerCase()
            ) {
              setSelectedId(null);
            }
          } else {
            onAddItems(transformed);
          }

          setBulkTransferOpen(false);
          setSelectedBulkIds([]);
          setConfirmBulkDelete(false);

          if (options.switchToTargetBrand) {
            onSelectBrand(options.targetBrand.id);
            setBrandFilter(options.targetBrand.brandName);
          }

          const actionVerb = options.mode === 'move' ? 'dipindahkan' : 'diduplikat';
          const extras: string[] = [];
          if (options.resetStatusToDraft || options.mode === 'copy') {
            extras.push('status direset ke Draft');
          }
          if (options.clearOldVisuals) {
            extras.push('poster lama dilepas');
          }
          const extraText = extras.length > 0 ? ` (${extras.join(', ')})` : '';
          onNotify(
            `${transformed.length} konten berhasil ${actionVerb} ke Brand "${options.targetBrand.brandName}"${extraText}.`
          );
        };

        return (
          <BulkTransferBrandModal
            open={bulkTransferOpen}
            selectedItems={targets}
            brands={modalBrands}
            activeBrand={activeBrand}
            onClose={() => setBulkTransferOpen(false)}
            onConfirm={handleBulkTransferConfirm}
          />
        );
      })()}

      {actionMenuItemId && (() => {
        const menuItem = items.find((it) => it.id === actionMenuItemId);
        if (!menuItem) return null;
        const target = resolveWebhookTargetForBrand(undefined, menuItem.brandName);
        const webhookLabel = target.url
          ? `Kirim [${menuItem.brandName}] via ${target.provider}`
          : `Atur URL Webhook untuk ${menuItem.brandName}`;

        return (
          <QueueActionMenu
            item={menuItem}
            canEdit={canEdit}
            isCheckingGuardrail={checkingGuardrailId === menuItem.id}
            isSendingWebhook={sendingWebhookId === menuItem.id}
            isCopied={copiedId === menuItem.id}
            webhookTargetLabel={webhookLabel}
            hasSeoStudioHandler={Boolean(onSendToSeoStudio)}
            microToolUrl={getMicroToolUrlForItem(menuItem)}
            microToolLocked={!canEcosystemBridge}
            onRequestMicroToolUpgrade={handleLockedEcosystemBridge}
            onClose={() => setActionMenuItemId(null)}
            onEdit={() => openItemEditor(menuItem.id, false)}
            onOpenVisualStudio={() => openItemEditor(menuItem.id, true)}
            onOpenPreview={() => setPreviewItemId(menuItem.id)}
            onOpenTeleprompter={() => {
              setTeleprompterInitialTab('prompter');
              setTeleprompterItem(menuItem);
            }}
            onOpenVoiceover={() => {
              setTeleprompterInitialTab('voiceover');
              setTeleprompterItem(menuItem);
            }}
            onSendWebhook={() => handleSendSingleWebhook(menuItem)}
            onRunGuardrail={() => handleRunGuardrail(menuItem)}
            onRepurpose={() => setRepurposeItem(menuItem)}
            onSendToSeoStudio={() => onSendToSeoStudio?.(menuItem)}
            onTogglePublished={() => handleTogglePublished(menuItem)}
            onCopyBody={() => {
              navigator.clipboard?.writeText(menuItem.body);
              setCopiedId(menuItem.id);
              onNotify('Teks konten berhasil disalin ke clipboard.');
              setTimeout(() => setCopiedId(null), 1500);
            }}
            onDelete={() => {
              if (selectedId === menuItem.id) setSelectedId(null);
              onDeleteItem(menuItem.id);
              onNotify('Item dihapus dari Content Queue.');
            }}
          />
        );
      })()}

      {newsModalOpen && canEdit && (() => {
        const defaultTargetBrand =
          brandFilter !== 'All' && brandFilter !== ARCHIVED_BRAND_FILTER
            ? brands.find((b) => b.brandName === brandFilter) ?? activeBrand
            : activeBrand;
        return (
          <NewsToContentModal
            brands={brands}
            defaultBrand={defaultTargetBrand}
            onAddItems={(newItems) => {
              onAddItems(newItems);
              if (newItems[0]) {
                setSelectedId(newItems[0].id);
              }
            }}
            onSaveBrand={onSaveBrand}
            onOpenTeleprompterItem={(item) => {
              setTeleprompterInitialTab('prompter');
              setTeleprompterItem(item);
            }}
            onNotify={onNotify}
            onClose={() => setNewsModalOpen(false)}
          />
        );
      })()}

      {youtubeModalOpen && canEdit && (() => {
        const defaultTargetBrand =
          brandFilter !== 'All' && brandFilter !== ARCHIVED_BRAND_FILTER
            ? brands.find((b) => b.brandName === brandFilter) ?? activeBrand
            : activeBrand;
        return (
          <YoutubeToContentModal
            brands={brands}
            defaultBrand={defaultTargetBrand}
            onAddItems={(newItems) => {
              onAddItems(newItems);
              if (newItems[0]) {
                setSelectedId(newItems[0].id);
              }
            }}
            onSaveBrand={onSaveBrand}
            onOpenTeleprompterItem={(item) => {
              setTeleprompterInitialTab('prompter');
              setTeleprompterItem(item);
            }}
            onNotify={onNotify}
            onClose={() => setYoutubeModalOpen(false)}
          />
        );
      })()}

      {businessMachineImportOpen && canEdit && (() => {
        const defaultTargetBrand =
          brandFilter !== 'All' && brandFilter !== ARCHIVED_BRAND_FILTER
            ? brands.find((b) => b.brandName === brandFilter) ?? activeBrand
            : activeBrand;
        return (
          <BusinessMachineImportModal
            brands={brands}
            defaultBrand={defaultTargetBrand}
            onAddItems={(newItems) => {
              onAddItems(newItems);
              if (newItems[0]) {
                setSelectedId(newItems[0].id);
              }
            }}
            onSaveBrand={onSaveBrand}
            onNotify={onNotify}
            onClose={() => setBusinessMachineImportOpen(false)}
          />
        );
      })()}

      {quickStoryModalOpen && canEdit && (() => {
        const defaultTargetBrand = quickStoryBrandOverride
          ? brands.find((b) => b.brandName === quickStoryBrandOverride) ?? activeBrand
          : brandFilter !== 'All' && brandFilter !== ARCHIVED_BRAND_FILTER
            ? brands.find((b) => b.brandName === brandFilter) ?? activeBrand
            : activeBrand;
        const recentQueueTitlesByBrand: Record<string, string[]> = {};
        for (const qItem of items) {
          const bName = qItem.brandName;
          if (!recentQueueTitlesByBrand[bName]) {
            recentQueueTitlesByBrand[bName] = [];
          }
          if (recentQueueTitlesByBrand[bName].length < 12 && qItem.title.trim()) {
            recentQueueTitlesByBrand[bName].push(qItem.title.trim());
          }
        }
        return (
          <QuickDailyStoryModal
            brands={brands}
            defaultBrand={defaultTargetBrand}
            recentQueueTitlesByBrand={recentQueueTitlesByBrand}
            onAddItem={(newItem, openVisualStudio) => {
              onAddItem(newItem);
              if (openVisualStudio) {
                openItemEditor(newItem.id, true);
              } else {
                setSelectedId(newItem.id);
              }
            }}
            onNotify={onNotify}
            onClose={() => {
              setQuickStoryModalOpen(false);
              setQuickStoryBrandOverride(null);
            }}
          />
        );
      })()}

      {handoffModalItemId && (() => {
        const liveItem = items.find((i) => i.id === handoffModalItemId);
        if (!liveItem) return null;
        return (
          <MobileHandoffModal
            item={liveItem}
            workspaceId={cloudWorkspaceId ?? null}
            hasUnsavedVisualChanges={handoffHasUnsavedVisuals}
            isUploadingVisuals={handoffUploadingVisuals}
            onSyncVisualsToCloud={
              handoffSyncFnRef.current
                ? async () => {
                    const syncFn = handoffSyncFnRef.current;
                    if (!syncFn) return;
                    setHandoffUploadingVisuals(true);
                    try {
                      await syncFn();
                      setHandoffHasUnsavedVisuals(false);
                    } finally {
                      setHandoffUploadingVisuals(false);
                    }
                  }
                : undefined
            }
            onMarkPublished={
              canEdit
                ? (target) => {
                    if (target.status !== 'Published') {
                      handleTogglePublished(target);
                    }
                  }
                : undefined
            }
            onNotify={onNotify}
            onClose={() => {
              setHandoffModalItemId(null);
              setHandoffHasUnsavedVisuals(false);
              handoffSyncFnRef.current = undefined;
            }}
          />
        );
      })()}

      {pendingImmediateSendItem && (() => {
        const target = pendingImmediateSendItem;
        const scheduleInfo = buildScheduledWibInfo(target.scheduledFor, target.scheduledTime);
        const isFutureScheduled = Boolean(scheduleInfo && scheduleInfo.ms > Date.now() + 60_000);
        const isAlreadyPublished = target.status === 'Published';
        const formattedSchedule = formatShortScheduledWib(
          target.scheduledFor,
          target.scheduledTime
        );
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 backdrop-blur-[2px] p-4"
            onClick={() => setPendingImmediateSendItem(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white border border-[#E6DFD5] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-[#FAF6F0] border-b border-[#E6DFD5] flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-0.5 p-2 rounded-xl bg-[#FEF3E7] text-[#D26D14] shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#162A47]">
                      {isAlreadyPublished
                        ? 'Konten Sudah Berstatus Published'
                        : 'Kirim Langsung Sekarang atau Jadwalkan?'}
                    </h3>
                    <p className="text-xs text-[#64748B] truncate mt-0.5">{target.title}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingImmediateSendItem(null)}
                  aria-label="Tutup dialog"
                  className="p-1 text-[#64748B] hover:text-[#162A47] rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3 text-xs text-[#334155] leading-relaxed">
                {isAlreadyPublished ? (
                  <p>
                    Konten ini sudah pernah ditandai <strong>Published</strong>
                    {target.publishedAt ? ` (Terkirim ${formatShortDate(target.publishedAt)})` : ''}.
                    Mengirim ulang langsung ke Webhook bisa menyebabkan posting ganda.
                  </p>
                ) : (
                  <p>
                    Konten ini memiliki jadwal tayang pada{' '}
                    <strong className="text-[#162A47]">{formattedSchedule}</strong>. Tombol{' '}
                    <strong>Kirim Sekarang</strong> akan langsung mengirim konten ke Webhook{' '}
                    <strong>detik ini juga</strong> tanpa menunggu jadwal.
                  </p>
                )}

                {isFutureScheduled && (
                  <div className="p-3 rounded-xl bg-[#EEF7F4] border border-[#1A7A62]/25 text-[#162A47] flex items-start gap-2">
                    <CalendarClock className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
                    <div>
                      Ingin konten tayang otomatis pada <strong>{formattedSchedule}</strong>? Pilih
                      tombol hijau di bawah untuk mengaktifkan{' '}
                      <strong>Auto-Publish Terjadwal</strong>.
                    </div>
                  </div>
                )}

                <div className="pt-2 flex flex-col gap-2">
                  {isFutureScheduled && (
                    <button
                      type="button"
                      onClick={() => {
                        const itemToArm = target;
                        setPendingImmediateSendItem(null);
                        handleRowToggleAutoPublish(itemToArm, true);
                      }}
                      className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-xl transition-colors"
                    >
                      <CalendarClock className="w-4 h-4" />
                      <span>
                        {isAlreadyPublished
                          ? `Jadwalkan Ulang Auto-Publish (${formattedSchedule})`
                          : `Jadwalkan Auto-Publish (${formattedSchedule})`}
                      </span>
                    </button>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPendingImmediateSendItem(null)}
                      className="flex-1 h-9 px-3 text-xs font-semibold text-[#475569] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const itemToSend = target;
                        setPendingImmediateSendItem(null);
                        void executeSendSingleWebhookNow(itemToSend);
                      }}
                      className="flex-1 h-9 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#D26D14] bg-[#FFF7ED] hover:bg-[#FDE6CE] border border-[#E87D1E]/40 rounded-xl transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {isAlreadyPublished ? 'Tetap Kirim Ulang' : 'Tetap Kirim Sekarang'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {recoveryModalOpen && isSuperAdmin && (
        <QStashRecoveryModal
          existingItems={items}
          onRestoreItems={({ updatedItems, newItems }) => {
            if (updatedItems.length > 0) {
              if (onBulkUpdateItems) {
                onBulkUpdateItems(updatedItems);
              } else {
                updatedItems.forEach((it) => onUpdateItem(it));
              }
            }
            if (newItems.length > 0) {
              onAddItems(newItems);
            }
          }}
          onNotify={onNotify}
          onClose={() => setRecoveryModalOpen(false)}
        />
      )}
      {agencyHubModalOpen && isSuperAdmin && (
        <AgencyHubModal
          cloudWorkspaceId={cloudWorkspaceId ?? null}
          brands={brands}
          activeBrand={activeBrand}
          items={items}
          researchRadarStore={researchRadarStore}
          onSyncAllBrandsResearchMemory={onSyncAllBrandsResearchMemory}
          onRestoreItems={({ updatedItems, newItems }) => {
            if (updatedItems.length > 0) {
              if (onBulkUpdateItems) {
                onBulkUpdateItems(updatedItems);
              } else {
                updatedItems.forEach((it) => onUpdateItem(it));
              }
            }
            if (newItems.length > 0) {
              onAddItems(newItems);
            }
          }}
          onAddItems={onAddItems}
          onNotify={onNotify}
          onClose={() => setAgencyHubModalOpen(false)}
        />
      )}
      {obeeMotionModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setObeeMotionModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-[#E6DFD5] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#162A47] px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-white">
                <Film className="w-4 h-4 text-[#5EEAD4]" />
                <h3 className="text-sm font-bold">
                  Pengaturan URL Studio Video (KineticFlow, obeeMotion &amp; CutFlow)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setObeeMotionModalOpen(false)}
                className="text-slate-300 hover:text-white p-1 rounded"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-[#475569] leading-relaxed">
                Atur alamat produksi <strong>KineticFlow</strong>, <strong>obeeMotion</strong>, dan <strong>CutFlow</strong>. Saat Anda klik tombol kirim dari Content Queue, MARKETEAM otomatis mengirim parameter{' '}
                <code className="font-mono text-[11px] bg-[#FAF6F0] px-1 py-0.5 rounded border border-[#E6DFD5]">
                  ?source=marketeam&amp;brand&amp;title&amp;script&amp;tagline&amp;cta&amp;channel&amp;brandColor
                </code>
                {' '}sekaligus menyalin naskah lengkap ke clipboard.
              </p>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#162A47]">
                  URL KineticFlow Studio (Video Tipografi / Motion Cepat)
                </label>
                <input
                  type="url"
                  value={obeeMotionUrlDraft}
                  onChange={(e) => {
                    setObeeMotionUrlDraft(e.target.value);
                    if (obeeMotionUrlError) setObeeMotionUrlError(null);
                  }}
                  placeholder="https://kinetikflow.vercel.app/"
                  className="w-full h-10 px-3 text-xs font-mono text-[#162A47] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#162A47]">
                  URL obeeMotion Studio (AI Motion Explainer &amp; B-Roll Studio)
                </label>
                <input
                  type="url"
                  value={obeeMotionStudioUrlDraft}
                  onChange={(e) => {
                    setObeeMotionStudioUrlDraft(e.target.value);
                    if (obeeMotionUrlError) setObeeMotionUrlError(null);
                  }}
                  placeholder="https://obeemotion.vercel.app/"
                  className="w-full h-10 px-3 text-xs font-mono text-[#162A47] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 focus:border-[#0E7490]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#162A47]">
                  URL CutFlow Studio (AI Video Editor &amp; Motion Director)
                </label>
                <input
                  type="url"
                  value={cutFlowStudioUrlDraft}
                  onChange={(e) => {
                    setCutFlowStudioUrlDraft(e.target.value);
                    if (obeeMotionUrlError) setObeeMotionUrlError(null);
                  }}
                  placeholder="https://cutflow-drab.vercel.app/"
                  className="w-full h-10 px-3 text-xs font-mono text-[#162A47] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30 focus:border-[#C2410C]"
                />
              </div>

              {obeeMotionUrlError && (
                <p className="text-[11px] text-[#DC2626] font-medium">{obeeMotionUrlError}</p>
              )}

              {isGeminiCanvasUrl(obeeMotionUrlDraft || obeeMotionUrl) ? (
                <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] text-[11px] text-[#92400E] leading-relaxed">
                  <strong>Mode Preview Gemini Canvas:</strong> Parameter URL umumnya diblokir iframe Google Canvas. Ganti ke URL produksi Vercel agar Deep-Link 1-Klik langsung terisi otomatis.
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#EEF7F4] border border-[#B6DDD2] text-[11px] text-[#14634F] leading-relaxed">
                  <strong>URL Produksi Aktif:</strong> Deep-Link 1-Klik siap mengirim Brand, Judul, Naskah, Warna Brand, dan CTA langsung ke KineticFlow, obeeMotion, maupun CutFlow.
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6DFD5]">
                <button
                  type="button"
                  onClick={() => {
                    setObeeMotionUrlDraft(DEFAULT_OBEEMOTION_URL);
                    setObeeMotionStudioUrlDraft(DEFAULT_OBEEMOTION_STUDIO_URL);
                    setCutFlowStudioUrlDraft(DEFAULT_CUTFLOW_STUDIO_URL);
                    setObeeMotionUrlError(null);
                  }}
                  className="text-xs font-medium text-[#64748B] hover:text-[#162A47]"
                >
                  Reset ke URL Default
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setObeeMotionModalOpen(false)}
                    className="h-9 px-3.5 text-xs font-semibold text-[#475569] bg-[#FAF6F0] hover:bg-[#EFE7DC] border border-[#E6DFD5] rounded-lg"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveObeeMotionUrl}
                    className="h-9 px-4 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg"
                  >
                    Simpan URL
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {canEdit && (
        <QueueCleanupModal
          isOpen={cleanupModalOpen}
          onClose={() => setCleanupModalOpen(false)}
          items={items}
          activeBrand={activeBrand}
          brands={brands}
          onBulkDelete={(idsToDelete) => {
            if (selectedId && idsToDelete.includes(selectedId)) {
              setSelectedId(null);
            }
            const deletedSet = new Set(idsToDelete);
            setSelectedBulkIds((prev) => prev.filter((id) => !deletedSet.has(id)));
            if (onBulkDeleteItems) {
              onBulkDeleteItems(idsToDelete);
            } else {
              idsToDelete.forEach((id) => onDeleteItem(id));
            }
          }}
          onBulkUpdateStatus={(targetItems, nextStatus) => {
            const now = new Date().toISOString();
            const updated = targetItems.map((it) => {
              if (
                (nextStatus === 'Published' || nextStatus === 'Draft') &&
                it.cloudScheduleMessageId
              ) {
                void requestCancelCloudWebhookSchedule(it.cloudScheduleMessageId).catch(
                  () => undefined
                );
              }
              return {
                ...it,
                status: nextStatus,
                publishedAt:
                  nextStatus === 'Published' ? it.publishedAt || now : undefined,
                autoPublishEnabled:
                  nextStatus === 'Published' || nextStatus === 'Draft'
                    ? false
                    : it.autoPublishEnabled,
                cloudScheduleMessageId:
                  nextStatus === 'Published' || nextStatus === 'Draft'
                    ? undefined
                    : it.cloudScheduleMessageId,
                cloudScheduleAtIso:
                  nextStatus === 'Published' || nextStatus === 'Draft'
                    ? undefined
                    : it.cloudScheduleAtIso,
                updatedAt: now,
              };
            });
            if (onBulkUpdateItems) {
              onBulkUpdateItems(updated);
            } else {
              updated.forEach((it) => onUpdateItem(it));
            }
            onNotify(
              `${updated.length} konten berhasil diubah statusnya menjadi "${nextStatus}".`
            );
          }}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
