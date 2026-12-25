import {
  ArrowDown,
  BookOpen,
  Briefcase,
  Camera,
  Check,
  ChevronDown,
  Code2,
  DatabaseBackup,
  Download,
  ExternalLink,
  FileText,
  FolderKanban,
  FolderOpen,
  Globe,
  Link2,
  Loader2,
  Palette,
  Plus,
  Presentation,
  RotateCcw,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type ClipboardEvent, type DragEvent, type FormEvent, type KeyboardEvent } from 'react';
import {
  requestBrandBrainUrlIngest,
  requestVisualIdentityExtract,
  requestVisualIdentityRecommendations,
} from '../lib/apiClient';
import {
  compressImageFileForAudit,
  extractImageFilesFromClipboard,
  type UploadedAuditImage,
} from '../lib/imageUploadCompress';
import {
  DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
  parseDriveFolderId,
  rememberBrandSubfolder,
  resolvePreferredBrandDriveTarget,
  upsertSavedDriveFolder,
} from '../lib/googleDriveAssets';
import {
  buildBusinessMachineBrandClipboard,
  buildBusinessMachineDeepLink,
  DEFAULT_BUSINESS_MACHINE_URL,
  loadSavedBusinessMachineUrl,
  normalizeBusinessMachineUrl,
  saveBusinessMachineUrl,
} from '../lib/businessMachineBridge';
import {
  parseWorkspaceBackupFile,
  type WorkspaceBackupSnapshot,
} from '../lib/storage';
import {
  isKaidahKerjaBrand,
  KAIDAH_KERJA_LOGO_ALT,
  KAIDAH_KERJA_LOGO_PRIMARY,
  type KaidahKerjaLogoVariant,
} from '../lib/kaidahKerjaStarterKit';
import { isLaluMahendraBrand } from '../lib/laluMahendraStarterKit';
import {
  BRAND_BRAIN_PRESETS,
  BRAND_VISUAL_PRESETS,
  DEFAULT_BRAND_VISUAL_IDENTITY,
  DEFAULT_PERSONAL_BRAND_PROFILE,
  getBrandVisualIdentity,
  getPersonalBrandProfile,
  getVisualFontOption,
  isCommunityBrand,
  isPersonalBrand,
  resolveBrandMode,
  sanitizeCanvaUrl,
  sanitizeHexColor,
  VISUAL_FONT_OPTIONS,
  type BrandBrain,
  type BrandCharacterAsset,
  type BrandDeepMarketResearchResult,
  type BrandDocumentIngestResult,
  type BrandKnowledgeDocument,
  type BrandMode,
  type BrandValuePropositionArchitecture,
  type BrandVisualIdentity,
  type OutputLanguage,
  type PersonalPronoun,
  type ShowcaseProject,
  type UrlIngestResult,
  type VisualFontStyle,
  type VisualIdentityExtractResult,
  type VisualIdentityRecommendationOption,
  type VisualIdentityRecommendationsResult,
  type VisualLayoutStyle,
} from '../shared/marketingTypes';
import { BrandCharacterAssetsSection } from './BrandCharacterAssetsSection';
import {
  BrandDeepResearchPanel,
  type DeepResearchApplyMode,
} from './BrandDeepResearchPanel';
import {
  BrandDocumentIngestPanel,
  BrandKnowledgeBaseSection,
  type DocumentIngestApplyMode,
} from './BrandKnowledgePanels';
import { BrandVpArchitectSection } from './BrandVpArchitectSection';

interface BrandBrainViewProps {
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  workspaceRole?: 'owner' | 'editor' | 'viewer';
  workspaceCounts?: {
    campaigns: number;
    queue: number;
  };
  garvinoesStarterReady?: {
    hasBrand: boolean;
    missingItemCount: number;
    needsResearchUpgrade?: boolean;
  };
  onInstallGarvinoesStarterKit?: (openQueueAfter?: boolean) => void;
  marketeamStarterReady?: {
    hasBrand: boolean;
    missingCarouselCount: number;
    needsEcosystemUpgrade?: boolean;
  };
  onInstallMarketeamStarterKit?: (openQueueAfter?: boolean) => void;
  feedKreatifStarterReady?: {
    hasBrand: boolean;
    missingCarouselCount: number;
  };
  onInstallFeedKreatifStarterKit?: (openQueueAfter?: boolean) => void;
  obeeAcademyStarterReady?: {
    hasBrand: boolean;
    missingCarouselCount: number;
    needsVisualUpgrade?: boolean;
  };
  onInstallObeeAcademyStarterKit?: (openQueueAfter?: boolean) => void;
  buktiIndonesiaStarterReady?: {
    hasBrand: boolean;
    missingQueueCount: number;
    needsBlueprintUpgrade?: boolean;
  };
  onInstallBuktiIndonesiaStarterKit?: (openQueueAfter?: boolean) => void;
  kaidahKerjaStarterReady?: {
    hasBrand: boolean;
    missingQueueCount: number;
    needsBlueprintUpgrade?: boolean;
  };
  onInstallKaidahKerjaStarterKit?: (
    openQueueAfter?: boolean,
    logoVariant?: KaidahKerjaLogoVariant
  ) => void;
  onSyncDriveFolderId?: (folderId: string) => void;
  onSelectBrand: (id: string) => void;
  onSaveBrand: (updated: BrandBrain) => void;
  onCreateBrand: (brand: BrandBrain) => void;
  onDeleteBrand: (id: string) => void;
  onExportWorkspaceBackup?: () => void;
  onRestoreWorkspaceBackup?: (snapshot: WorkspaceBackupSnapshot) => void;
  onOpenPeriodicBrandAudit?: () => void;
  onNotify: (message: string) => void;
}

function linesToArray(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function commaToArray(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function mergeUniqueStrings(existing: string[], incoming: string[], maxItems: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...existing, ...incoming]) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

function detectSocialPlatformName(rawUrl: string): string | null {
  const trimmed = rawUrl.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.includes('instagram.com')) return 'Instagram';
  if (trimmed.includes('tiktok.com')) return 'TikTok';
  if (trimmed.includes('facebook.com') || trimmed.includes('fb.com')) return 'Facebook';
  if (trimmed.includes('linkedin.com')) return 'LinkedIn';
  if (trimmed.includes('threads.net') || trimmed.includes('threads.com')) return 'Threads';
  if (trimmed.includes('x.com/') || trimmed.includes('twitter.com')) return 'X / Twitter';
  if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) return 'YouTube';
  return null;
}

function extractHandleFromSocialUrl(rawUrl: string): string | undefined {
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('instagram.com') || host.includes('tiktok.com') || host.includes('threads.')) {
      const seg = parsed.pathname.split('/').filter(Boolean)[0];
      if (seg && !['p', 'reel', 'reels', 'explore', 'stories'].includes(seg.toLowerCase())) {
        return seg.startsWith('@') ? seg : `@${seg}`;
      }
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function getPreviewContrastText(hex: string): string {
  const clean = sanitizeHexColor(hex, '#162A47').slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.56 ? '#162A47' : '#FFFFFF';
}

function resizeBrandLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      reject(new Error('Format logo harus PNG, JPG, atau WebP.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Ukuran file logo maksimal 5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file logo.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Gagal membaca data logo.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar logo tidak valid atau rusak.'));
      img.onload = () => {
        const maxDim = 240;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser gagal memproses gambar logo.'));
          return;
        }
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function resizeReferenceScreenshotFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      reject(new Error('Format gambar referensi harus PNG, JPG, atau WebP.'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Ukuran gambar referensi maksimal 10 MB per file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file screenshot.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Gagal membaca data screenshot.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('File screenshot tidak valid atau rusak.'));
      img.onload = () => {
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser gagal memproses screenshot.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function labelFontStyle(style: VisualFontStyle): string {
  return getVisualFontOption(style).shortLabel;
}

function labelLayoutStyle(style: VisualLayoutStyle): string {
  if (style === 'minimal-frame') return 'Minimal Frame';
  if (style === 'bold-split') return 'Bold Split';
  return 'Editorial Card';
}

export function BrandBrainView({
  brands,
  activeBrand,
  workspaceRole = 'owner',
  workspaceCounts,
  garvinoesStarterReady,
  onInstallGarvinoesStarterKit,
  marketeamStarterReady,
  onInstallMarketeamStarterKit,
  feedKreatifStarterReady,
  onInstallFeedKreatifStarterKit,
  obeeAcademyStarterReady,
  onInstallObeeAcademyStarterKit,
  buktiIndonesiaStarterReady,
  onInstallBuktiIndonesiaStarterKit,
  kaidahKerjaStarterReady,
  onInstallKaidahKerjaStarterKit,
  onSyncDriveFolderId,
  onSelectBrand,
  onSaveBrand,
  onCreateBrand,
  onDeleteBrand,
  onExportWorkspaceBackup,
  onRestoreWorkspaceBackup,
  onOpenPeriodicBrandAudit,
  onNotify,
}: BrandBrainViewProps) {
  const isOwner = workspaceRole === 'owner';
  const isViewer = workspaceRole === 'viewer';
  const isCoreLocked = !isOwner;
  const [showStarterDrawer, setShowStarterDrawer] = useState(false);
  const [selectedKaidahLogoVariant, setSelectedKaidahLogoVariant] =
    useState<KaidahKerjaLogoVariant>('primary');
  const [driveTargetVersion, setDriveTargetVersion] = useState(0);
  const [showBrandDriveEditor, setShowBrandDriveEditor] = useState(false);
  const [brandDriveLinkInput, setBrandDriveLinkInput] = useState('');
  const [brandDriveLabelInput, setBrandDriveLabelInput] = useState('');
  const [brandDriveError, setBrandDriveError] = useState<string | null>(null);
  const initialPersonal = getPersonalBrandProfile(activeBrand);
  const [brandName, setBrandName] = useState(activeBrand.brandName);
  const [brandMode, setBrandMode] = useState<BrandMode>(resolveBrandMode(activeBrand));
  const [personalRoleTitle, setPersonalRoleTitle] = useState(initialPersonal.roleTitle);
  const [personalPronoun, setPersonalPronoun] = useState<PersonalPronoun>(
    initialPersonal.pronoun
  );
  const [personalStoryPillarsText, setPersonalStoryPillarsText] = useState(
    initialPersonal.storyPillars.join('\n')
  );
  const [personalAffiliatedBusiness, setPersonalAffiliatedBusiness] = useState(
    initialPersonal.affiliatedBusiness || ''
  );
  const [personalSignatureSignOff, setPersonalSignatureSignOff] = useState(
    initialPersonal.signatureSignOff || ''
  );
  const [industryNiche, setIndustryNiche] = useState(activeBrand.industryNiche);
  const [productDetails, setProductDetails] = useState(activeBrand.productDetails);
  const [usp, setUsp] = useState(activeBrand.usp);
  const [demographics, setDemographics] = useState(activeBrand.targetAudience.demographics);
  const [psychographics, setPsychographics] = useState(activeBrand.targetAudience.psychographics);
  const [painPointsText, setPainPointsText] = useState(
    activeBrand.targetAudience.corePainPoints.join('\n')
  );
  const [toneStyle, setToneStyle] = useState(activeBrand.toneOfVoice.style);
  const [doUseText, setDoUseText] = useState(activeBrand.toneOfVoice.doUse.join('\n'));
  const [avoidWordsText, setAvoidWordsText] = useState(
    activeBrand.toneOfVoice.avoidWords.join(', ')
  );
  const [competitorsText, setCompetitorsText] = useState(activeBrand.competitors.join(', '));
  const [defaultLanguage, setDefaultLanguage] = useState<OutputLanguage>(
    activeBrand.defaultLanguage
  );
  const [visualIdentity, setVisualIdentity] = useState<BrandVisualIdentity>(() =>
    getBrandVisualIdentity(activeBrand)
  );
  const [showcaseProjects, setShowcaseProjects] = useState<ShowcaseProject[]>(
    () => activeBrand.showcaseProjects ?? []
  );
  const [characterAssets, setCharacterAssets] = useState<BrandCharacterAsset[]>(
    () => activeBrand.characterAssets ?? []
  );
  const [knowledgeDocs, setKnowledgeDocs] = useState<BrandKnowledgeDocument[]>(
    () => activeBrand.knowledgeDocs ?? []
  );
  const [valuePropositionArchitecture, setValuePropositionArchitecture] = useState<
    BrandValuePropositionArchitecture | undefined
  >(() => activeBrand.valuePropositionArchitecture);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectClient, setNewProjectClient] = useState('');
  const [newProjectAngle, setNewProjectAngle] = useState('');
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [visualAiTab, setVisualAiTab] = useState<'extract' | 'recommend'>('extract');
  const [refScreenshots, setRefScreenshots] = useState<string[]>([]);
  const [isExtractingVisual, setIsExtractingVisual] = useState(false);
  const [visualExtractResult, setVisualExtractResult] =
    useState<VisualIdentityExtractResult | null>(null);
  const [visualStyleDirection, setVisualStyleDirection] = useState('');
  const [isRecommendingVisual, setIsRecommendingVisual] = useState(false);
  const [visualRecsResult, setVisualRecsResult] =
    useState<VisualIdentityRecommendationsResult | null>(null);
  const [visualAiError, setVisualAiError] = useState<string | null>(null);
  const [showJsonPreview, setShowJsonPreview] = useState(false);
  const [showBackupPanel, setShowBackupPanel] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<WorkspaceBackupSnapshot | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [businessMachineUrl, setBusinessMachineUrl] = useState<string>(() =>
    loadSavedBusinessMachineUrl()
  );
  const [showBusinessMachineModal, setShowBusinessMachineModal] = useState(false);
  const [businessMachineUrlDraft, setBusinessMachineUrlDraft] = useState<string>(() =>
    loadSavedBusinessMachineUrl()
  );
  const [businessMachineUrlError, setBusinessMachineUrlError] = useState<string | null>(null);
  const [exportingDeckFormat, setExportingDeckFormat] = useState<null | 'pptx' | 'pdf'>(null);
  const [exportingPlaybookMode, setExportingPlaybookMode] = useState<null | 'playbook' | 'ebook'>(
    null
  );
  const [showPlaybookMenu, setShowPlaybookMenu] = useState(false);
  const playbookMenuRef = useRef<HTMLDivElement | null>(null);
  const [deckExportError, setDeckExportError] = useState<string | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const [ingestBrandUrl, setIngestBrandUrl] = useState('');
  const [ingestBrandMode, setIngestBrandMode] = useState<BrandMode>('business');
  const [competitorUrlList, setCompetitorUrlList] = useState<string[]>([]);
  const [competitorDraftUrl, setCompetitorDraftUrl] = useState('');
  const [ingestSocialSnippet, setIngestSocialSnippet] = useState('');
  const [ingestScreenshots, setIngestScreenshots] = useState<UploadedAuditImage[]>([]);
  const [isDraggingScreenshot, setIsDraggingScreenshot] = useState(false);
  const [showSocialSnippetBox, setShowSocialSnippetBox] = useState(false);
  const [ingestTargetMode, setIngestTargetMode] = useState<'new' | 'overwrite'>('overwrite');
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [pendingUrlAudit, setPendingUrlAudit] = useState<UrlIngestResult | null>(null);
  const [ingestResultBanner, setIngestResultBanner] = useState<{
    brandId: string;
    brandName: string;
    notes: string;
  } | null>(null);

  const formSectionRef = useRef<HTMLFormElement | null>(null);
  const knowledgeBaseSectionRef = useRef<HTMLDivElement | null>(null);
  const vpArchitectSectionRef = useRef<HTMLDivElement | null>(null);
  const socialSnippetRef = useRef<HTMLTextAreaElement | null>(null);
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);

  const detectedSocialPlatform = detectSocialPlatformName(ingestBrandUrl);
  const snippetBoxVisible = showSocialSnippetBox || Boolean(detectedSocialPlatform);
  const canRunIngest =
    !isIngesting &&
    (ingestBrandUrl.trim().length > 0 ||
      ingestSocialSnippet.trim().length >= 25 ||
      ingestScreenshots.length > 0);

  useEffect(() => {
    const personal = getPersonalBrandProfile(activeBrand);
    setBrandName(activeBrand.brandName);
    setBrandMode(resolveBrandMode(activeBrand));
    setPersonalRoleTitle(personal.roleTitle);
    setPersonalPronoun(personal.pronoun);
    setPersonalStoryPillarsText(personal.storyPillars.join('\n'));
    setPersonalAffiliatedBusiness(personal.affiliatedBusiness || '');
    setPersonalSignatureSignOff(personal.signatureSignOff || '');
    setIndustryNiche(activeBrand.industryNiche);
    setProductDetails(activeBrand.productDetails);
    setUsp(activeBrand.usp);
    setDemographics(activeBrand.targetAudience.demographics);
    setPsychographics(activeBrand.targetAudience.psychographics);
    setPainPointsText(activeBrand.targetAudience.corePainPoints.join('\n'));
    setToneStyle(activeBrand.toneOfVoice.style);
    setDoUseText(activeBrand.toneOfVoice.doUse.join('\n'));
    setAvoidWordsText(activeBrand.toneOfVoice.avoidWords.join(', '));
    setCompetitorsText(activeBrand.competitors.join(', '));
    setDefaultLanguage(activeBrand.defaultLanguage);
    setVisualIdentity(getBrandVisualIdentity(activeBrand));
    setShowcaseProjects(activeBrand.showcaseProjects ?? []);
    setCharacterAssets(activeBrand.characterAssets ?? []);
    setKnowledgeDocs(activeBrand.knowledgeDocs ?? []);
    setValuePropositionArchitecture(activeBrand.valuePropositionArchitecture);
    setNewProjectName('');
    setNewProjectClient('');
    setNewProjectAngle('');
    setLogoUploadError(null);
    setRefScreenshots([]);
    setVisualExtractResult(null);
    setVisualRecsResult(null);
    setVisualAiError(null);
    setJustSaved(false);
  }, [activeBrand.id, activeBrand.updatedAt]);

  function handleAddShowcaseProject() {
    const projectName = newProjectName.trim();
    const clientOrContext = newProjectClient.trim();
    const angleOrHighlight = newProjectAngle.trim();
    if (!projectName) return;
    const item: ShowcaseProject = {
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      projectName,
      clientOrContext: clientOrContext || brandName.trim() || activeBrand.brandName,
      visualHook: angleOrHighlight || 'Studi kasus nyata di lapangan',
    };
    setShowcaseProjects((prev) => [item, ...prev].slice(0, 12));
    setNewProjectName('');
    setNewProjectClient('');
    setNewProjectAngle('');
  }

  function handleRemoveShowcaseProject(id: string) {
    setShowcaseProjects((prev) => prev.filter((p) => p.id !== id));
  }

  function buildDraftBrand(): BrandBrain {
    const storyPillars = linesToArray(personalStoryPillarsText);
    return {
      id: activeBrand.id,
      brandName:
        brandName.trim() ||
        (brandMode === 'personal'
          ? 'Profil Personal'
          : brandMode === 'community'
          ? 'Nama Komunitas'
          : 'Brand Tanpa Nama'),
      brandMode,
      personalProfile:
        brandMode === 'personal'
          ? {
              roleTitle: personalRoleTitle.trim(),
              pronoun: personalPronoun,
              storyPillars:
                storyPillars.length > 0
                  ? storyPillars
                  : [...DEFAULT_PERSONAL_BRAND_PROFILE.storyPillars],
              affiliatedBusiness: personalAffiliatedBusiness.trim() || undefined,
              signatureSignOff: personalSignatureSignOff.trim() || undefined,
            }
          : undefined,
      industryNiche: industryNiche.trim(),
      productDetails: productDetails.trim(),
      usp: usp.trim(),
      targetAudience: {
        demographics: demographics.trim(),
        psychographics: psychographics.trim(),
        corePainPoints: linesToArray(painPointsText),
      },
      toneOfVoice: {
        style: toneStyle.trim(),
        doUse: linesToArray(doUseText),
        avoidWords: commaToArray(avoidWordsText),
      },
      competitors: commaToArray(competitorsText),
      defaultLanguage,
      visualIdentity: {
        primaryColor: sanitizeHexColor(
          visualIdentity.primaryColor,
          DEFAULT_BRAND_VISUAL_IDENTITY.primaryColor
        ),
        secondaryColor: sanitizeHexColor(
          visualIdentity.secondaryColor,
          DEFAULT_BRAND_VISUAL_IDENTITY.secondaryColor
        ),
        accentColor: sanitizeHexColor(
          visualIdentity.accentColor,
          DEFAULT_BRAND_VISUAL_IDENTITY.accentColor
        ),
        textColor: sanitizeHexColor(
          visualIdentity.textColor,
          DEFAULT_BRAND_VISUAL_IDENTITY.textColor
        ),
        fontStyle: visualIdentity.fontStyle,
        layoutStyle: visualIdentity.layoutStyle,
        logoDataUrl: visualIdentity.logoDataUrl,
        watermarkHandle: visualIdentity.watermarkHandle?.trim().slice(0, 48) || undefined,
        canvaWorkspaceUrl: sanitizeCanvaUrl(visualIdentity.canvaWorkspaceUrl),
      },
      showcaseProjects: showcaseProjects.length > 0 ? showcaseProjects : undefined,
      characterAssets: characterAssets.length > 0 ? characterAssets : undefined,
      knowledgeDocs: knowledgeDocs.length > 0 ? knowledgeDocs : undefined,
      valuePropositionArchitecture: valuePropositionArchitecture || undefined,
      updatedAt: new Date().toISOString(),
    };
  }

  function handleChangeCharacterAssets(next: BrandCharacterAsset[], autoPersist = false) {
    setCharacterAssets(next);
    if (!autoPersist || isViewer) return;
    const nowIso = new Date().toISOString();
    const draft = buildDraftBrand();
    const updated: BrandBrain = isOwner
      ? {
          ...draft,
          characterAssets: next.length > 0 ? next : undefined,
          updatedAt: nowIso,
        }
      : {
          ...activeBrand,
          showcaseProjects: draft.showcaseProjects,
          characterAssets: next.length > 0 ? next : undefined,
          visualIdentity: draft.visualIdentity,
          updatedAt: nowIso,
        };
    onSaveBrand(updated);
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (isViewer) {
      onNotify('Mode Viewer (Baca Saja) — Anda tidak memiliki izin menyimpan perubahan Brand Brain.');
      return;
    }
    const draft = buildDraftBrand();
    const updated: BrandBrain = isOwner
      ? draft
      : {
          ...activeBrand,
          showcaseProjects: draft.showcaseProjects,
          characterAssets: draft.characterAssets,
          visualIdentity: draft.visualIdentity,
          updatedAt: draft.updatedAt,
        };
    onSaveBrand(updated);
    setJustSaved(true);
    onNotify(
      isOwner
        ? `Brand Brain${
            updated.brandMode === 'personal'
              ? ' (Mode Personal Brand)'
              : updated.brandMode === 'community'
              ? ' (Mode Komunitas)'
              : ''
          } "${updated.brandName}" disimpan dan aktif untuk semua agen & poster.`
        : `Showcase Vault, Karakter & Visual Identity untuk "${updated.brandName}" berhasil disimpan.`
    );
    setTimeout(() => setJustSaved(false), 2500);
  }

  async function handleExportCompanyDeck(format: 'pptx' | 'pdf') {
    if (exportingDeckFormat) return;
    setExportingDeckFormat(format);
    setDeckExportError(null);
    try {
      const brandForDeck = buildDraftBrand();
      const { exportBrandDeckPdf, exportBrandDeckPptx } = await import(
        '../lib/brandDeckExporter'
      );
      const fileName =
        format === 'pptx'
          ? await exportBrandDeckPptx(brandForDeck)
          : await exportBrandDeckPdf(brandForDeck);
      onNotify(
        format === 'pptx'
          ? `Company Profile & Pitch Deck editable (.PPTX) diunduh: ${fileName} — siap dibuka di PowerPoint, Google Slides, atau Canva.`
          : `Company Profile & Pitch Deck 16:9 (.PDF) diunduh: ${fileName} — siap dikirim ke klien/instansi.`
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal membuat file Company Profile & Pitch Deck.';
      setDeckExportError(message);
      onNotify(`Gagal ekspor deck: ${message}`);
    } finally {
      setExportingDeckFormat(null);
    }
  }

  useEffect(() => {
    if (!showPlaybookMenu) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        playbookMenuRef.current &&
        !playbookMenuRef.current.contains(event.target as Node)
      ) {
        setShowPlaybookMenu(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showPlaybookMenu]);

  async function handleExportBrandPlaybook(mode: 'playbook' | 'ebook') {
    if (exportingPlaybookMode || exportingDeckFormat) return;
    setShowPlaybookMenu(false);
    setExportingPlaybookMode(mode);
    setDeckExportError(null);
    try {
      const { exportActiveBrandPlaybookPdf, exportBrandBrainBlueprintEbookPdf } = await import(
        '../lib/brandBrainPlaybookExporter'
      );
      const fileName =
        mode === 'playbook'
          ? await exportActiveBrandPlaybookPdf(buildDraftBrand())
          : await exportBrandBrainBlueprintEbookPdf();
      onNotify(
        mode === 'playbook'
          ? `Playbook & Worksheet Brand Aktif (A4 PDF) diunduh: ${fileName}`
          : `eBook The Brand Brain Blueprint 14 Bab (A4 PDF) diunduh: ${fileName} — siap direview & dijadikan produk digital.`
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal menyusun dokumen A4 PDF.';
      setDeckExportError(message);
      onNotify(`Gagal ekspor PDF A4: ${message}`);
    } finally {
      setExportingPlaybookMode(null);
    }
  }

  function handleCreateNewBrand() {
    const newBrand: BrandBrain = {
      id: `brand_${Date.now()}`,
      brandName: 'Brand Baru',
      brandMode: 'business',
      industryNiche: 'DTC / SaaS / Layanan Profesional',
      productDetails: '',
      usp: '',
      targetAudience: {
        demographics: '',
        psychographics: '',
        corePainPoints: [],
      },
      toneOfVoice: {
        style: 'Jelas, persuasif, natural, tanpa klaim berlebihan',
        doUse: ['Fakta spesifik', 'Bahasa langsung ke inti masalah'],
        avoidWords: ['Ajaib', '100% pasti'],
      },
      competitors: [],
      defaultLanguage: 'id',
      visualIdentity: { ...DEFAULT_BRAND_VISUAL_IDENTITY },
      updatedAt: new Date().toISOString(),
    };
    onCreateBrand(newBrand);
    onNotify('Profil Brand Brain baru dibuat. Pilih Mode Bisnis, Personal Brand, atau Komunitas di Bagian 01.');
  }

  function handleLoadPreset(preset: BrandBrain) {
    const personal = getPersonalBrandProfile(preset);
    setBrandName(preset.brandName);
    setBrandMode(resolveBrandMode(preset));
    setPersonalRoleTitle(personal.roleTitle);
    setPersonalPronoun(personal.pronoun);
    setPersonalStoryPillarsText(personal.storyPillars.join('\n'));
    setPersonalAffiliatedBusiness(personal.affiliatedBusiness || '');
    setPersonalSignatureSignOff(personal.signatureSignOff || '');
    setIndustryNiche(preset.industryNiche);
    setProductDetails(preset.productDetails);
    setUsp(preset.usp);
    setDemographics(preset.targetAudience.demographics);
    setPsychographics(preset.targetAudience.psychographics);
    setPainPointsText(preset.targetAudience.corePainPoints.join('\n'));
    setToneStyle(preset.toneOfVoice.style);
    setDoUseText(preset.toneOfVoice.doUse.join('\n'));
    setAvoidWordsText(preset.toneOfVoice.avoidWords.join(', '));
    setCompetitorsText(preset.competitors.join(', '));
    setDefaultLanguage(preset.defaultLanguage);
    setVisualIdentity(getBrandVisualIdentity(preset));
    setShowcaseProjects(preset.showcaseProjects ?? []);
    setCharacterAssets(preset.characterAssets ?? []);
    setKnowledgeDocs(preset.knowledgeDocs ?? []);
    setIngestResultBanner(null);
    onNotify(`Template "${preset.brandName}" dimuat ke form. Klik Simpan Brand Brain untuk menerapkan.`);
  }

  function handleApplyDocumentIngest(
    result: BrandDocumentIngestResult,
    fileName: string,
    mode: DocumentIngestApplyMode
  ) {
    const newKnowledgeDoc: BrandKnowledgeDocument = {
      id: `kdoc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fileName,
      docTitle: result.docTitle || fileName,
      category: result.category,
      uploadedAt: new Date().toISOString(),
      brandStoryAndOverview: result.brandStoryAndOverview || '',
      brandValues: result.brandValues ?? [],
      taglines: result.taglines ?? [],
      keyProductsOrServices: result.keyProductsOrServices ?? [],
      visualAndPhotoGuidelines: result.visualAndPhotoGuidelines || '',
      keyFactsAndProofPoints: result.keyFactsAndProofPoints ?? [],
    };

    if (mode === 'new-brand') {
      const nextVisual: BrandVisualIdentity = result.extractedVisualIdentity
        ? {
            primaryColor: sanitizeHexColor(
              result.extractedVisualIdentity.primaryColor,
              DEFAULT_BRAND_VISUAL_IDENTITY.primaryColor
            ),
            secondaryColor: sanitizeHexColor(
              result.extractedVisualIdentity.secondaryColor,
              DEFAULT_BRAND_VISUAL_IDENTITY.secondaryColor
            ),
            accentColor: sanitizeHexColor(
              result.extractedVisualIdentity.accentColor,
              DEFAULT_BRAND_VISUAL_IDENTITY.accentColor
            ),
            textColor: sanitizeHexColor(
              result.extractedVisualIdentity.textColor,
              DEFAULT_BRAND_VISUAL_IDENTITY.textColor
            ),
            fontStyle: result.extractedVisualIdentity.fontStyle,
            layoutStyle: result.extractedVisualIdentity.layoutStyle,
            watermarkHandle: result.extractedVisualIdentity.detectedHandle,
          }
        : { ...DEFAULT_BRAND_VISUAL_IDENTITY };

      const newBrand: BrandBrain = {
        id: `brand_${Date.now()}`,
        brandName: (result.brandName || result.docTitle || 'Brand dari Dokumen').slice(0, 120),
        brandMode,
        industryNiche: result.industryNiche || '',
        productDetails: result.productDetails || '',
        usp: result.usp || '',
        targetAudience: {
          demographics: result.targetAudience?.demographics || '',
          psychographics: result.targetAudience?.psychographics || '',
          corePainPoints: result.targetAudience?.corePainPoints ?? [],
        },
        toneOfVoice: {
          style: result.toneOfVoice?.style || '',
          doUse: result.toneOfVoice?.doUse ?? [],
          avoidWords: result.toneOfVoice?.avoidWords ?? [],
        },
        competitors: result.competitors ?? [],
        defaultLanguage: result.defaultLanguage === 'en' ? 'en' : 'id',
        visualIdentity: nextVisual,
        knowledgeDocs: [newKnowledgeDoc],
        updatedAt: new Date().toISOString(),
      };
      onCreateBrand(newBrand);
      onNotify(
        `Profil baru "${newBrand.brandName}" berhasil dibuat dari dokumen "${newKnowledgeDoc.docTitle}" dan langsung aktif.`
      );
      return;
    }

    const currentDraft = buildDraftBrand();
    const nextKnowledgeDocs = [newKnowledgeDoc, ...knowledgeDocs].slice(0, 10);

    if (mode === 'knowledge-only') {
      const updatedBrand: BrandBrain = {
        ...currentDraft,
        knowledgeDocs: nextKnowledgeDocs,
        updatedAt: new Date().toISOString(),
      };
      setKnowledgeDocs(nextKnowledgeDocs);
      onSaveBrand(updatedBrand);
      onNotify(
        `Dokumen "${newKnowledgeDoc.docTitle}" disimpan ke Brand Knowledge Base "${updatedBrand.brandName}" untuk semua agen AI.`
      );
      return;
    }

    // Smart Merge mode: enrich empty fields and deduplicate lists without overwriting existing valuable data
    const mergedIndustry = currentDraft.industryNiche.trim()
      ? currentDraft.industryNiche
      : result.industryNiche || '';

    const mergedProductDetails = (() => {
      const existing = currentDraft.productDetails.trim();
      const incoming = (result.productDetails || '').trim();
      if (!existing) return incoming;
      if (!incoming || existing.toLowerCase().includes(incoming.slice(0, 60).toLowerCase())) {
        return existing;
      }
      return `${existing}\n\n[Tambahan dari ${newKnowledgeDoc.docTitle}]: ${incoming}`.slice(0, 3800);
    })();

    const mergedUsp = (() => {
      const existing = currentDraft.usp.trim();
      const incoming = (result.usp || '').trim();
      if (!existing) return incoming;
      if (!incoming || existing.toLowerCase().includes(incoming.slice(0, 50).toLowerCase())) {
        return existing;
      }
      return `${existing} | ${incoming}`.slice(0, 1900);
    })();

    const mergedDemographics = currentDraft.targetAudience.demographics.trim()
      ? currentDraft.targetAudience.demographics
      : result.targetAudience?.demographics || '';

    const mergedPsychographics = currentDraft.targetAudience.psychographics.trim()
      ? currentDraft.targetAudience.psychographics
      : result.targetAudience?.psychographics || '';

    const mergedPainPoints = mergeUniqueStrings(
      currentDraft.targetAudience.corePainPoints,
      result.targetAudience?.corePainPoints ?? [],
      15
    );

    const mergedToneStyle = currentDraft.toneOfVoice.style.trim()
      ? currentDraft.toneOfVoice.style
      : result.toneOfVoice?.style || '';

    const mergedDoUse = mergeUniqueStrings(
      currentDraft.toneOfVoice.doUse,
      result.toneOfVoice?.doUse ?? [],
      20
    );

    const mergedAvoidWords = mergeUniqueStrings(
      currentDraft.toneOfVoice.avoidWords,
      result.toneOfVoice?.avoidWords ?? [],
      25
    );

    const mergedCompetitors = mergeUniqueStrings(
      currentDraft.competitors,
      result.competitors ?? [],
      20
    );

    const updatedBrand: BrandBrain = {
      ...currentDraft,
      brandName:
        currentDraft.brandName === 'Brand Baru' && result.brandName
          ? result.brandName
          : currentDraft.brandName,
      industryNiche: mergedIndustry,
      productDetails: mergedProductDetails,
      usp: mergedUsp,
      targetAudience: {
        demographics: mergedDemographics,
        psychographics: mergedPsychographics,
        corePainPoints: mergedPainPoints,
      },
      toneOfVoice: {
        style: mergedToneStyle,
        doUse: mergedDoUse,
        avoidWords: mergedAvoidWords,
      },
      competitors: mergedCompetitors,
      knowledgeDocs: nextKnowledgeDocs,
      updatedAt: new Date().toISOString(),
    };

    setBrandName(updatedBrand.brandName);
    setIndustryNiche(updatedBrand.industryNiche);
    setProductDetails(updatedBrand.productDetails);
    setUsp(updatedBrand.usp);
    setDemographics(updatedBrand.targetAudience.demographics);
    setPsychographics(updatedBrand.targetAudience.psychographics);
    setPainPointsText(updatedBrand.targetAudience.corePainPoints.join('\n'));
    setToneStyle(updatedBrand.toneOfVoice.style);
    setDoUseText(updatedBrand.toneOfVoice.doUse.join('\n'));
    setAvoidWordsText(updatedBrand.toneOfVoice.avoidWords.join(', '));
    setCompetitorsText(updatedBrand.competitors.join(', '));
    setKnowledgeDocs(nextKnowledgeDocs);
    onSaveBrand(updatedBrand);
    onNotify(
      `Dokumen "${newKnowledgeDoc.docTitle}" berhasil digabungkan ke Brand Brain "${updatedBrand.brandName}" & disimpan otomatis.`
    );
  }

  function handleApplyDeepResearch(
    result: BrandDeepMarketResearchResult,
    mode: DeepResearchApplyMode,
    includeEnhancedUsp: boolean
  ) {
    const currentDraft = buildDraftBrand();
    const enrich = result.brandBrainEnrichment;
    const dateStamp = new Date().toISOString().slice(0, 10);
    const researchDocId = `doc_deep_research_${currentDraft.id.slice(0, 24)}_${Date.now().toString(36)}`.slice(
      0,
      78
    );

    const keywordHighlights = result.keywordClusters
      .slice(0, 5)
      .map(
        (c) =>
          `[${c.intent}] ${c.clusterName}: ${c.keywords.slice(0, 4).join(', ')}`.slice(0, 215)
      );

    const competitorHighlights = result.competitorMatrix
      .slice(0, 5)
      .map(
        (c) =>
          `Kompetitor ${c.name} (${c.priceTier}): ${c.blindSpotOrGap}`.slice(0, 215)
      );

    const combinedProductsOrGaps = [...keywordHighlights, ...competitorHighlights].slice(0, 12);

    const researchKnowledgeDoc: BrandKnowledgeDocument = {
      id: researchDocId,
      fileName: `Riset Google Mendalam — ${currentDraft.brandName} (${dateStamp}).md`.slice(0, 138),
      docTitle: (
        enrich.knowledgeDocTitle ||
        `Riset Google Mendalam · ${currentDraft.brandName}`
      ).slice(0, 138),
      category: 'other',
      uploadedAt: result.researchedAt || new Date().toISOString(),
      brandStoryAndOverview: (
        enrich.knowledgeDocStory ||
        `${result.executiveSummary} ${result.positioningGapSummary}`
      ).slice(0, 1580),
      brandValues: enrich.knowledgeDocValues.slice(0, 10),
      taglines: enrich.knowledgeDocTaglines.slice(0, 8),
      keyProductsOrServices: combinedProductsOrGaps,
      visualAndPhotoGuidelines: result.recommendedContentAngles
        .slice(0, 4)
        .map((a) => `[${a.channel}] ${a.title} — ${a.whyItWins}`)
        .join(' | ')
        .slice(0, 1180),
      keyFactsAndProofPoints: mergeUniqueStrings(
        enrich.knowledgeDocFacts,
        [
          result.buyerSentiment.ratingOrTrustSignal
            ? `Sentimen Pembeli: ${result.buyerSentiment.ratingOrTrustSignal}`
            : '',
          ...result.buyerSentiment.realObjectionsAndFaqs.map((o) => `FAQ/Keberatan: ${o}`),
        ],
        12
      ).map((item) => item.slice(0, 235)),
    };

    const nextKnowledgeDocs = [researchKnowledgeDoc, ...knowledgeDocs].slice(0, 10);

    if (mode === 'knowledge-only') {
      setKnowledgeDocs(nextKnowledgeDocs);
      const updatedBrand: BrandBrain = {
        ...currentDraft,
        knowledgeDocs: nextKnowledgeDocs,
        updatedAt: new Date().toISOString(),
      };
      onSaveBrand(updatedBrand);
      onNotify(
        `Laporan "${researchKnowledgeDoc.docTitle}" disimpan ke Brand Knowledge Base "${updatedBrand.brandName}".`
      );
      return;
    }

    const mergedPainPoints = mergeUniqueStrings(
      currentDraft.targetAudience.corePainPoints,
      enrich.suggestedPainPoints,
      15
    );
    const mergedCompetitors = mergeUniqueStrings(
      currentDraft.competitors,
      enrich.suggestedCompetitors,
      20
    );
    const mergedDoUse = mergeUniqueStrings(
      currentDraft.toneOfVoice.doUse,
      enrich.suggestedDoUse,
      20
    );
    const nextUsp =
      includeEnhancedUsp && enrich.suggestedEnhancedUsp.trim()
        ? enrich.suggestedEnhancedUsp.trim().slice(0, 1950)
        : currentDraft.usp;

    const nextVpArch = result.valuePropositionArchitecture ?? currentDraft.valuePropositionArchitecture;
    const updatedBrand: BrandBrain = {
      ...currentDraft,
      usp: nextUsp,
      targetAudience: {
        ...currentDraft.targetAudience,
        corePainPoints: mergedPainPoints,
      },
      toneOfVoice: {
        ...currentDraft.toneOfVoice,
        doUse: mergedDoUse,
      },
      competitors: mergedCompetitors,
      knowledgeDocs: nextKnowledgeDocs,
      valuePropositionArchitecture: nextVpArch,
      updatedAt: new Date().toISOString(),
    };

    setUsp(updatedBrand.usp);
    setPainPointsText(updatedBrand.targetAudience.corePainPoints.join('\n'));
    setDoUseText(updatedBrand.toneOfVoice.doUse.join('\n'));
    setCompetitorsText(updatedBrand.competitors.join(', '));
    setKnowledgeDocs(nextKnowledgeDocs);
    setValuePropositionArchitecture(nextVpArch);
    onSaveBrand(updatedBrand);
    onNotify(
      `Riset Google Mendalam + Arsitektur Value Proposition berhasil diterapkan ke Brand Brain "${updatedBrand.brandName}" & disimpan ke Cloud.`
    );
  }

  function handleApplyVisualFromDocument(
    extractedVisual: NonNullable<BrandDocumentIngestResult['extractedVisualIdentity']>
  ) {
    const nextVisual: BrandVisualIdentity = {
      ...visualIdentity,
      primaryColor: sanitizeHexColor(
        extractedVisual.primaryColor,
        visualIdentity.primaryColor
      ),
      secondaryColor: sanitizeHexColor(
        extractedVisual.secondaryColor,
        visualIdentity.secondaryColor
      ),
      accentColor: sanitizeHexColor(
        extractedVisual.accentColor,
        visualIdentity.accentColor
      ),
      textColor: sanitizeHexColor(
        extractedVisual.textColor,
        visualIdentity.textColor
      ),
      fontStyle: extractedVisual.fontStyle,
      layoutStyle: extractedVisual.layoutStyle,
      watermarkHandle: extractedVisual.detectedHandle || visualIdentity.watermarkHandle,
    };
    setVisualIdentity(nextVisual);
    const updatedBrand: BrandBrain = {
      ...buildDraftBrand(),
      visualIdentity: nextVisual,
      updatedAt: new Date().toISOString(),
    };
    onSaveBrand(updatedBrand);
    onNotify('Palet warna & gaya visual dari PDF berhasil diterapkan ke Identitas Visual Brand.');
  }

  function handleAddManualKnowledgeDoc(newDoc: BrandKnowledgeDocument) {
    const nextDocs = [newDoc, ...knowledgeDocs].slice(0, 10);
    setKnowledgeDocs(nextDocs);
    const updatedBrand: BrandBrain = {
      ...buildDraftBrand(),
      knowledgeDocs: nextDocs,
      updatedAt: new Date().toISOString(),
    };
    onSaveBrand(updatedBrand);
    onNotify(`Catatan pengetahuan "${newDoc.docTitle}" ditambahkan & disimpan ke Brand Knowledge Base.`);
  }

  function handleRemoveKnowledgeDoc(id: string) {
    const target = knowledgeDocs.find((d) => d.id === id);
    const nextDocs = knowledgeDocs.filter((d) => d.id !== id);
    setKnowledgeDocs(nextDocs);
    const updatedBrand: BrandBrain = {
      ...buildDraftBrand(),
      knowledgeDocs: nextDocs.length > 0 ? nextDocs : undefined,
      updatedAt: new Date().toISOString(),
    };
    onSaveBrand(updatedBrand);
    onNotify(
      target
        ? `Dokumen "${target.docTitle}" dihapus dari Brand Knowledge Base.`
        : 'Dokumen dihapus dari Brand Knowledge Base.'
    );
  }

  function handleBackupFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const snapshot = parseWorkspaceBackupFile(String(reader.result ?? ''));
        setPendingRestore(snapshot);
      } catch (err) {
        setPendingRestore(null);
        setBackupError(err instanceof Error ? err.message : 'Gagal membaca file backup.');
      }
    };
    reader.onerror = () => {
      setBackupError('Tidak dapat membaca file backup yang dipilih.');
    };
    reader.readAsText(file);
  }

  async function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoUploadError(null);
    try {
      const resizedDataUrl = await resizeBrandLogoFile(file);
      setVisualIdentity((prev) => ({ ...prev, logoDataUrl: resizedDataUrl }));
      onNotify('Logo klien berhasil diunggah. Klik "Simpan Brand Brain" untuk mengunci perubahan.');
    } catch (err) {
      setLogoUploadError(err instanceof Error ? err.message : 'Gagal mengunggah logo.');
    }
  }

  async function handleReferenceScreenshotsUpload(e: ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    e.target.value = '';
    setVisualAiError(null);

    try {
      const remainingSlots = Math.max(0, 3 - refScreenshots.length);
      if (remainingSlots === 0) {
        setVisualAiError('Maksimal 3 gambar referensi. Hapus salah satu jika ingin mengganti.');
        return;
      }
      const processed: string[] = [];
      for (const file of files.slice(0, remainingSlots)) {
        const resized = await resizeReferenceScreenshotFile(file);
        processed.push(resized);
      }
      setRefScreenshots((prev) => [...prev, ...processed].slice(0, 3));
    } catch (err) {
      setVisualAiError(err instanceof Error ? err.message : 'Gagal memproses gambar referensi.');
    }
  }

  async function handleExtractVisualFromScreenshots() {
    if (refScreenshots.length === 0 || isExtractingVisual) return;
    setIsExtractingVisual(true);
    setVisualAiError(null);
    try {
      const res = await requestVisualIdentityExtract({
        images: refScreenshots,
        brandName: brandName.trim() || activeBrand.brandName,
        language: defaultLanguage,
      });
      const extracted = res.data;
      setVisualExtractResult(extracted);
      setVisualIdentity((prev) => ({
        ...prev,
        primaryColor: extracted.primaryColor,
        secondaryColor: extracted.secondaryColor,
        accentColor: extracted.accentColor,
        textColor: extracted.textColor,
        fontStyle: extracted.fontStyle,
        layoutStyle: extracted.layoutStyle,
        watermarkHandle: extracted.detectedHandle || prev.watermarkHandle,
      }));
      onNotify(
        'Visual Identity berhasil diekstrak dari referensi & langsung diterapkan ke pratinjau. Klik "Simpan Brand Brain" untuk menyimpan.'
      );
    } catch (err) {
      setVisualAiError(
        err instanceof Error ? err.message : 'Gagal mengekstrak Visual Identity dari gambar.'
      );
    } finally {
      setIsExtractingVisual(false);
    }
  }

  async function handleGenerateVisualRecommendations() {
    if (isRecommendingVisual) return;
    setIsRecommendingVisual(true);
    setVisualAiError(null);
    try {
      const draft = buildDraftBrand();
      const res = await requestVisualIdentityRecommendations({
        brand: draft,
        stylePreference: visualStyleDirection.trim() || undefined,
        language: defaultLanguage,
      });
      setVisualRecsResult(res.data);
      onNotify(
        `AI menyiapkan ${res.data.options.length} rekomendasi Visual Identity untuk "${draft.brandName}". Pilih salah satu untuk langsung diterapkan.`
      );
    } catch (err) {
      setVisualAiError(
        err instanceof Error ? err.message : 'Gagal membuat rekomendasi Visual Identity AI.'
      );
    } finally {
      setIsRecommendingVisual(false);
    }
  }

  function handleApplyVisualRecommendation(opt: VisualIdentityRecommendationOption) {
    setVisualIdentity((prev) => ({
      ...prev,
      primaryColor: opt.primaryColor,
      secondaryColor: opt.secondaryColor,
      accentColor: opt.accentColor,
      textColor: opt.textColor,
      fontStyle: opt.fontStyle,
      layoutStyle: opt.layoutStyle,
    }));
    onNotify(
      `Konsep "${opt.conceptName}" diterapkan ke form & pratinjau. Klik "Simpan Brand Brain" untuk menyimpan.`
    );
  }

  function splitUrlCandidates(raw: string): string[] {
    return raw
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function handleAddCompetitorUrls(rawInput?: string) {
    const source = rawInput ?? competitorDraftUrl;
    const incoming = splitUrlCandidates(source);
    if (incoming.length === 0) return;

    setCompetitorUrlList((prev) => {
      const merged = [...prev];
      for (const candidate of incoming) {
        if (merged.length >= 8) break;
        if (!merged.some((existing) => existing.toLowerCase() === candidate.toLowerCase())) {
          merged.push(candidate);
        }
      }
      return merged;
    });
    setCompetitorDraftUrl('');
  }

  function handleCompetitorKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCompetitorUrls();
    }
  }

  function handleRemoveCompetitorUrl(index: number) {
    setCompetitorUrlList((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleIngestScreenshotFiles(files: File[]) {
    if (!files.length) return;
    setIngestError(null);
    const remaining = Math.max(0, 4 - ingestScreenshots.length);
    if (remaining === 0) {
      setIngestError('Maksimal 4 gambar screenshot website. Hapus salah satu untuk mengganti.');
      return;
    }
    try {
      const processed: UploadedAuditImage[] = [];
      for (let i = 0; i < Math.min(files.length, remaining); i += 1) {
        const compressed = await compressImageFileForAudit(files[i], {
          maxDim: 1280,
          quality: 0.82,
          defaultLabel: `Screenshot Website ${ingestScreenshots.length + i + 1}`,
        });
        processed.push(compressed);
      }
      setIngestScreenshots((prev) => [...prev, ...processed].slice(0, 4));
    } catch (err) {
      setIngestError(err instanceof Error ? err.message : 'Gagal memproses gambar screenshot.');
    }
  }

  function handleScreenshotPaste(e: ClipboardEvent<HTMLDivElement>) {
    const pasted = extractImageFilesFromClipboard(e.clipboardData);
    if (pasted.length > 0) {
      e.preventDefault();
      void handleIngestScreenshotFiles(pasted);
    }
  }

  function handleScreenshotDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingScreenshot(false);
    const dropped = Array.from(e.dataTransfer.files || []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (dropped.length > 0) {
      void handleIngestScreenshotFiles(dropped);
    }
  }

  function applyExtractedUrlAuditToBrandBrain(extracted: UrlIngestResult) {
    const isBlankNewProfile =
      activeBrand.brandName === 'Brand Baru' && !activeBrand.productDetails.trim();
    const shouldOverwrite = ingestTargetMode === 'overwrite' || isBlankNewProfile;
    const targetBrandId = shouldOverwrite ? activeBrand.id : `brand_${Date.now()}`;

    const safePainPoints = Array.isArray(extracted.targetAudience?.corePainPoints)
      ? extracted.targetAudience.corePainPoints.filter(Boolean)
      : [];
    const safeDoUse = Array.isArray(extracted.toneOfVoice?.doUse)
      ? extracted.toneOfVoice.doUse.filter(Boolean)
      : [];
    const safeAvoidWords = Array.isArray(extracted.toneOfVoice?.avoidWords)
      ? extracted.toneOfVoice.avoidWords.filter(Boolean)
      : [];
    const safeCompetitors = Array.isArray(extracted.competitors)
      ? extracted.competitors.filter(Boolean)
      : [];
    const safeLang: OutputLanguage = extracted.defaultLanguage === 'en' ? 'en' : 'id';

    const guessedHandle = extractHandleFromSocialUrl(ingestBrandUrl);
    const nextVisualIdentity: BrandVisualIdentity = shouldOverwrite
      ? {
          ...getBrandVisualIdentity(activeBrand),
          watermarkHandle:
            getBrandVisualIdentity(activeBrand).watermarkHandle || guessedHandle,
        }
      : {
          ...DEFAULT_BRAND_VISUAL_IDENTITY,
          watermarkHandle: guessedHandle,
        };

    const nextPersonalProfile =
      ingestBrandMode === 'personal'
        ? {
            ...DEFAULT_PERSONAL_BRAND_PROFILE,
            roleTitle: (extracted.industryNiche || '').trim().slice(0, 120),
            pronoun: (safeLang === 'en' ? 'I' : 'aku') as PersonalPronoun,
          }
        : undefined;

    const appliedBrand: BrandBrain = {
      id: targetBrandId,
      brandName: (extracted.brandName || '').trim() || 'Brand Hasil Ekstraksi',
      brandMode: ingestBrandMode,
      personalProfile: nextPersonalProfile,
      industryNiche: (extracted.industryNiche || '').trim(),
      productDetails: (extracted.productDetails || '').trim(),
      usp: (extracted.usp || '').trim(),
      targetAudience: {
        demographics: (extracted.targetAudience?.demographics || '').trim(),
        psychographics: (extracted.targetAudience?.psychographics || '').trim(),
        corePainPoints: safePainPoints,
      },
      toneOfVoice: {
        style: (extracted.toneOfVoice?.style || '').trim(),
        doUse: safeDoUse,
        avoidWords: safeAvoidWords,
      },
      competitors: safeCompetitors,
      defaultLanguage: safeLang,
      visualIdentity: nextVisualIdentity,
      showcaseProjects: shouldOverwrite ? activeBrand.showcaseProjects : undefined,
      characterAssets: shouldOverwrite ? activeBrand.characterAssets : undefined,
      knowledgeDocs: shouldOverwrite ? activeBrand.knowledgeDocs : undefined,
      valuePropositionArchitecture: extracted.valuePropositionArchitecture,
      updatedAt: new Date().toISOString(),
    };

    setBrandName(appliedBrand.brandName);
    setBrandMode(ingestBrandMode);
    if (nextPersonalProfile) {
      setPersonalRoleTitle(nextPersonalProfile.roleTitle);
      setPersonalPronoun(nextPersonalProfile.pronoun);
      setPersonalStoryPillarsText(nextPersonalProfile.storyPillars.join('\n'));
      setPersonalAffiliatedBusiness(nextPersonalProfile.affiliatedBusiness || '');
      setPersonalSignatureSignOff(nextPersonalProfile.signatureSignOff || '');
    }
    setIndustryNiche(appliedBrand.industryNiche);
    setProductDetails(appliedBrand.productDetails);
    setUsp(appliedBrand.usp);
    setDemographics(appliedBrand.targetAudience.demographics);
    setPsychographics(appliedBrand.targetAudience.psychographics);
    setPainPointsText(appliedBrand.targetAudience.corePainPoints.join('\n'));
    setToneStyle(appliedBrand.toneOfVoice.style);
    setDoUseText(appliedBrand.toneOfVoice.doUse.join('\n'));
    setAvoidWordsText(appliedBrand.toneOfVoice.avoidWords.join(', '));
    setCompetitorsText(appliedBrand.competitors.join(', '));
    setDefaultLanguage(appliedBrand.defaultLanguage);
    setVisualIdentity(nextVisualIdentity);
    setValuePropositionArchitecture(appliedBrand.valuePropositionArchitecture);

    if (shouldOverwrite) {
      onSaveBrand(appliedBrand);
    } else {
      onCreateBrand(appliedBrand);
    }

    setIngestResultBanner({
      brandId: appliedBrand.id,
      brandName: appliedBrand.brandName,
      notes:
        extracted.extractionNotes ||
        'Profil merek & Arsitektur Value Proposition berhasil diterapkan ke Brand Brain aktif.',
    });
    onNotify(
      `Hasil Audit Visual & Arsitektur VP untuk "${appliedBrand.brandName}" berhasil diterapkan ke Brand Brain aktif.`
    );
  }

  async function handleUrlIngest() {
    if (!canRunIngest) return;
    setIsIngesting(true);
    setIngestError(null);
    setIngestResultBanner(null);

    try {
      const pendingCompetitors = splitUrlCandidates(competitorDraftUrl);
      const mergedCompetitors = Array.from(
        new Set([...competitorUrlList, ...pendingCompetitors])
      ).slice(0, 8);
      if (pendingCompetitors.length > 0) {
        setCompetitorUrlList(mergedCompetitors);
        setCompetitorDraftUrl('');
      }

      const res = await requestBrandBrainUrlIngest({
        brandUrl: ingestBrandUrl.trim() || undefined,
        competitorUrls: mergedCompetitors,
        socialSnippet: ingestSocialSnippet.trim() || undefined,
        screenshotImages:
          ingestScreenshots.length > 0
            ? ingestScreenshots.map((img) => ({ dataUrl: img.dataUrl, label: img.label }))
            : undefined,
        brandMode: ingestBrandMode,
        language: defaultLanguage,
      });
      const extracted = res.data;
      setPendingUrlAudit(extracted);

      if (extracted.visualAudit) {
        onNotify(
          `Audit Visual & Value Proposition selesai (Skor ${extracted.visualAudit.readinessScore}/100). Tinjau hasil lalu klik "Terapkan ke Brand Brain Aktif".`
        );
      } else {
        applyExtractedUrlAuditToBrandBrain(extracted);
      }
    } catch (err) {
      setIngestError(
        err instanceof Error ? err.message : 'Gagal menjalankan audit URL & screenshot merek.'
      );
    } finally {
      setIsIngesting(false);
    }
  }

  const draftPreview = buildDraftBrand();

  return (
    <div className="w-full space-y-6">
      {/* Main Ecosystem Navy-Header Card */}
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Brand Brain (Knowledge Base)
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              Konfigurasi konteks merek tunggal yang otomatis diwariskan ke Orchestrator dan seluruh 5 agen spesialis agar suara, USP, serta pantangan kata selalu konsisten.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenPeriodicBrandAudit && (
              <button
                type="button"
                onClick={onOpenPeriodicBrandAudit}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#E87D1E]" />
                <span>Evaluasi Bulanan</span>
              </button>
            )}
            {onExportWorkspaceBackup && onRestoreWorkspaceBackup && (
              <button
                type="button"
                onClick={() => {
                  setShowBackupPanel((prev) => !prev);
                  setBackupError(null);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <DatabaseBackup className="w-3.5 h-3.5" />
                <span>{showBackupPanel ? 'Tutup Backup' : 'Backup & Restore'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowJsonPreview((prev) => !prev)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{showJsonPreview ? 'Tutup JSON' : 'Lihat JSON'}</span>
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={handleCreateNewBrand}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Brand</span>
              </button>
            )}
          </div>
        </div>

        {(() => {
          const showMarketeamKit = Boolean(
            isOwner &&
              onInstallMarketeamStarterKit &&
              marketeamStarterReady &&
              (!marketeamStarterReady.hasBrand ||
                marketeamStarterReady.missingCarouselCount > 0 ||
                marketeamStarterReady.needsEcosystemUpgrade)
          );
          const showObeeKit = Boolean(
            isOwner &&
              onInstallObeeAcademyStarterKit &&
              obeeAcademyStarterReady &&
              (!obeeAcademyStarterReady.hasBrand ||
                obeeAcademyStarterReady.missingCarouselCount > 0 ||
                obeeAcademyStarterReady.needsVisualUpgrade)
          );
          const showGarvinoesKit = Boolean(
            isOwner &&
              onInstallGarvinoesStarterKit &&
              garvinoesStarterReady &&
              (!garvinoesStarterReady.hasBrand ||
                garvinoesStarterReady.missingItemCount > 0 ||
                garvinoesStarterReady.needsResearchUpgrade)
          );
          const showFeedKreatifKit = Boolean(
            isOwner &&
              onInstallFeedKreatifStarterKit &&
              feedKreatifStarterReady &&
              (!feedKreatifStarterReady.hasBrand ||
                feedKreatifStarterReady.missingCarouselCount > 0)
          );
          const showBuktiIndonesiaKit = Boolean(
            isOwner &&
              onInstallBuktiIndonesiaStarterKit &&
              buktiIndonesiaStarterReady &&
              (!buktiIndonesiaStarterReady.hasBrand ||
                buktiIndonesiaStarterReady.missingQueueCount > 0 ||
                buktiIndonesiaStarterReady.needsBlueprintUpgrade)
          );
          const showKaidahKerjaKit = Boolean(
            isOwner &&
              onInstallKaidahKerjaStarterKit &&
              kaidahKerjaStarterReady &&
              (!kaidahKerjaStarterReady.hasBrand ||
                kaidahKerjaStarterReady.missingQueueCount > 0 ||
                kaidahKerjaStarterReady.needsBlueprintUpgrade)
          );
          const availableKitCount =
            (showKaidahKerjaKit ? 1 : 0) +
            (showBuktiIndonesiaKit ? 1 : 0) +
            (showGarvinoesKit ? 1 : 0) +
            (showMarketeamKit ? 1 : 0) +
            (showObeeKit ? 1 : 0) +
            (showFeedKreatifKit ? 1 : 0);

          return (
            <>
              {/* Compact Single-Row Toolbar: Company Profile Deck + Collapsible Starter Kits */}
              <div className="px-6 py-3 bg-[#F6F9FC] border-b border-[#E6DFD5] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569] min-w-0">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#162A47]">
                    <Presentation className="w-3.5 h-3.5 text-[#E87D1E] shrink-0" />
                    <span>Company Profile Deck (12 Slide)</span>
                  </span>
                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                  <span className="font-medium text-[#1A7A62] truncate max-w-[200px]">
                    {brandName.trim() || activeBrand.brandName}
                  </span>
                  {deckExportError && (
                    <span className="text-[#B91C1C] font-medium">— {deckExportError}</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleExportCompanyDeck('pptx')}
                    disabled={exportingDeckFormat !== null}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1F3A5F] hover:bg-[#152A47] disabled:opacity-60 rounded-lg whitespace-nowrap transition-colors"
                  >
                    {exportingDeckFormat === 'pptx' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F28C28]" />
                    ) : (
                      <Presentation className="w-3.5 h-3.5 text-[#F28C28]" />
                    )}
                    <span>{exportingDeckFormat === 'pptx' ? 'Menyusun...' : 'Unduh .PPTX'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportCompanyDeck('pdf')}
                    disabled={exportingDeckFormat !== null}
                    className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#1F3A5F] bg-white hover:bg-[#EAF1F8] disabled:opacity-60 border border-[#CBD5E1] rounded-lg whitespace-nowrap transition-colors"
                  >
                    {exportingDeckFormat === 'pdf' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A7A62]" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-[#1A7A62]" />
                    )}
                    <span>{exportingDeckFormat === 'pdf' ? 'Menyusun...' : 'Unduh .PDF'}</span>
                  </button>
                  <div ref={playbookMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setShowPlaybookMenu((prev) => !prev)}
                      disabled={exportingPlaybookMode !== null || exportingDeckFormat !== null}
                      className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#1F3A5F] bg-[#FFF7EC] hover:bg-[#FDEBD3] disabled:opacity-60 border border-[#F19A38]/60 rounded-lg whitespace-nowrap transition-colors"
                    >
                      {exportingPlaybookMode !== null ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D97706]" />
                      ) : (
                        <BookOpen className="w-3.5 h-3.5 text-[#D97706]" />
                      )}
                      <span>
                        {exportingPlaybookMode === 'playbook'
                          ? 'Menyusun Playbook...'
                          : exportingPlaybookMode === 'ebook'
                          ? 'Menyusun eBook...'
                          : 'Playbook & eBook'}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#92400E]" />
                    </button>
                    {showPlaybookMenu && (
                      <div className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-72 max-w-[calc(100vw-2rem)] bg-white border border-[#D8D2C7] rounded-xl shadow-lg p-1.5 z-40">
                        <button
                          type="button"
                          onClick={() => handleExportBrandPlaybook('playbook')}
                          className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-[#F6F9FC] transition-colors flex items-start gap-2.5"
                        >
                          <FileText className="w-4 h-4 text-[#1F3A5F] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#162A47]">
                              Playbook &amp; Worksheet Brand (.PDF A4)
                            </p>
                            <p className="text-[11px] text-[#64748B] leading-snug mt-0.5">
                              Panduan lengkap {brandName.trim() || activeBrand.brandName} + checklist
                              audit &amp; lembar kerja siap cetak.
                            </p>
                          </div>
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => handleExportBrandPlaybook('ebook')}
                            className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-[#FFF7EC] transition-colors flex items-start gap-2.5 border-t border-[#EFECE6] mt-1 pt-2.5"
                          >
                            <BookOpen className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#162A47]">
                                eBook The Brand Brain Blueprint (14 Bab)
                              </p>
                              <p className="text-[11px] text-[#64748B] leading-snug mt-0.5">
                                Draf produk digital lengkap + 3 studi kasus nyata, 12 prompt AI,
                                audit 15 poin &amp; worksheet 12 kotak.
                              </p>
                            </div>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {(() => {
                    const liveBrandSnapshot: BrandBrain = {
                      ...activeBrand,
                      brandName: brandName.trim() || activeBrand.brandName,
                      industryNiche: industryNiche.trim() || activeBrand.industryNiche,
                      productDetails: productDetails.trim() || activeBrand.productDetails,
                      usp: usp.trim() || activeBrand.usp,
                      targetAudience: {
                        demographics:
                          demographics.trim() || activeBrand.targetAudience.demographics,
                        psychographics:
                          psychographics.trim() || activeBrand.targetAudience.psychographics,
                        corePainPoints: linesToArray(painPointsText),
                      },
                      toneOfVoice: {
                        ...activeBrand.toneOfVoice,
                        style: toneStyle.trim() || activeBrand.toneOfVoice.style,
                      },
                      defaultLanguage,
                    };
                    const bmLink = buildBusinessMachineDeepLink(
                      businessMachineUrl,
                      liveBrandSnapshot
                    );
                    return (
                      <div className="inline-flex items-stretch rounded-lg overflow-hidden border border-[#0F766E]/40 shadow-xs">
                        <a
                          href={bmLink.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            const fallbackText =
                              buildBusinessMachineBrandClipboard(liveBrandSnapshot);
                            if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                              navigator.clipboard.writeText(fallbackText).catch(() => {});
                            }
                            onNotify(
                              `Membuka obee Business Machine dengan konteks "${liveBrandSnapshot.brandName}" (ringkasan brand juga disalin ke clipboard).`
                            );
                          }}
                          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] whitespace-nowrap transition-colors"
                          title="Kirim konteks Brand Brain ini ke obee Business Machine untuk membuat ide produk digital, penawaran & iklan"
                        >
                          <Briefcase className="w-3.5 h-3.5 text-[#99F6E4] shrink-0" />
                          <span>Buat Produk Digital (Business Machine)</span>
                          <ExternalLink className="w-3 h-3 opacity-85 shrink-0" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setBusinessMachineUrlDraft(businessMachineUrl);
                            setBusinessMachineUrlError(null);
                            setShowBusinessMachineModal(true);
                          }}
                          className="inline-flex items-center justify-center w-8 h-8 bg-[#115E59] hover:bg-[#134E4A] text-[#CCFBF1] border-l border-white/15 transition-colors"
                          title="Atur URL obee Business Machine"
                          aria-label="Atur URL obee Business Machine"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })()}
                  {availableKitCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowStarterDrawer((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border whitespace-nowrap transition-colors ${
                        showStarterDrawer
                          ? 'bg-[#162A47] text-white border-[#162A47]'
                          : 'bg-[#FFF7ED] text-[#C65F0E] border-[#FED7AA] hover:bg-[#FFEDD5]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Template &amp; Starter Kit ({availableKitCount})</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          showStarterDrawer ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  )}
                </div>
              </div>

              {/* Direct Unmissable Banner for Newly Added Kaidah Kerja Starter Kit (before install) */}
              {showKaidahKerjaKit &&
                kaidahKerjaStarterReady &&
                onInstallKaidahKerjaStarterKit &&
                (!kaidahKerjaStarterReady.hasBrand || showStarterDrawer) && (
                  <div className="px-6 py-4 bg-[#F5F4F0] border-b border-[#E6DFD5] flex flex-col gap-3.5">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#172B45]">
                          {kaidahKerjaStarterReady.hasBrand &&
                          kaidahKerjaStarterReady.needsBlueprintUpgrade
                            ? 'Sinkronisasi Master Brand Brain v1.2 · Kaidah Kerja (@kaidahkerja)'
                            : 'Starter Kit Siap Pasang · Kaidah Kerja (@kaidahkerja)'}
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          Pasang profil lengkap <strong>Brand Brain Kaidah Kerja</strong>{' '}
                          (Palet <em>Navy Editorial</em> <code>#172B45</code> /{' '}
                          <code>#F5F4F0</code> / <code>#F19A38</code>, strategi{' '}
                          <strong>Dua Kacamata</strong>, gaya Reels <strong>Ambient Editorial</strong>{' '}
                          hujan/kereta pulang kerja, 6 Pilar &amp; pedoman akurasi) beserta{' '}
                          <strong>8 Draft Peluncuran Minggu 1–2</strong> ke Content Queue.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onInstallKaidahKerjaStarterKit(false, selectedKaidahLogoVariant)
                          }
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-[#F5F4F0] bg-[#172B45] hover:bg-[#0F1E32] rounded-lg whitespace-nowrap transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#F19A38]" />
                          <span>
                            {kaidahKerjaStarterReady.hasBrand &&
                            kaidahKerjaStarterReady.needsBlueprintUpgrade
                              ? 'Sinkronkan Kaidah Kerja'
                              : kaidahKerjaStarterReady.hasBrand &&
                                  kaidahKerjaStarterReady.missingQueueCount > 0
                                ? `Lengkapi ${kaidahKerjaStarterReady.missingQueueCount} Draft Peluncuran`
                                : 'Pasang Kaidah Kerja + 8 Draft'}
                          </span>
                        </button>
                        {(!kaidahKerjaStarterReady.hasBrand ||
                          kaidahKerjaStarterReady.missingQueueCount > 0) && (
                          <button
                            type="button"
                            onClick={() =>
                              onInstallKaidahKerjaStarterKit(true, selectedKaidahLogoVariant)
                            }
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#172B45] bg-white hover:bg-[#E9E6DE] border border-[#172B45]/25 rounded-lg whitespace-nowrap transition-colors"
                          >
                            <span>Pasang &amp; Buka Content Queue →</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Minimalist Profile Logo Picker & Direct Download for IG / Threads */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#E2DED4]">
                      {(
                        [
                          {
                            id: 'primary' as const,
                            label: 'Opsi A · Monogram "KK" (Rekomendasi)',
                            desc: 'Tegas, modern & sangat terbaca di avatar bulat 32px Instagram & Threads.',
                            src: KAIDAH_KERJA_LOGO_PRIMARY,
                            fileName: 'kaidahkerja-logo-monogram-kk.jpg',
                          },
                          {
                            id: 'alt' as const,
                            label: 'Opsi B · Ikon "Dua Kacamata"',
                            desc: 'Simbol dua bingkai seimbang (Karyawan & Manajemen) membentuk huruf K.',
                            src: KAIDAH_KERJA_LOGO_ALT,
                            fileName: 'kaidahkerja-logo-ikon-dua-kacamata.jpg',
                          },
                        ] as const
                      ).map((opt) => {
                        const isSelected = selectedKaidahLogoVariant === opt.id;
                        return (
                          <div
                            key={opt.id}
                            className={`flex items-center gap-3 p-2.5 rounded-xl border bg-white transition-colors ${
                              isSelected
                                ? 'border-[#172B45] ring-1 ring-[#172B45]/20'
                                : 'border-[#E2DED4] hover:border-[#172B45]/40'
                            }`}
                          >
                            <img
                              src={opt.src}
                              alt={opt.label}
                              className="w-12 h-12 rounded-full object-cover border-2 border-[#F19A38]/40 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-[#172B45] truncate">
                                {opt.label}
                              </div>
                              <p className="text-[11px] text-[#64748B] leading-snug mt-0.5">
                                {opt.desc}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedKaidahLogoVariant(opt.id)}
                                  className={`inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold rounded-md transition-colors ${
                                    isSelected
                                      ? 'bg-[#172B45] text-[#F5F4F0]'
                                      : 'bg-[#F5F4F0] text-[#172B45] hover:bg-[#E7E4DC]'
                                  }`}
                                >
                                  {isSelected && <Check className="w-3 h-3 text-[#F19A38]" />}
                                  <span>{isSelected ? 'Dipakai di Brand Brain' : 'Pilih Logo Ini'}</span>
                                </button>
                                <a
                                  href={opt.src}
                                  download={opt.fileName}
                                  className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#172B45] bg-white hover:bg-[#FFF7ED] border border-[#CBD5E1] rounded-md transition-colors"
                                >
                                  <Download className="w-3 h-3 text-[#F19A38]" />
                                  <span>Unduh (.jpg)</span>
                                </a>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* On-Demand Collapsible Starter Kits Drawer */}
              {showStarterDrawer && availableKitCount > 0 && (
                <div className="divide-y divide-[#E6DFD5] border-b border-[#E6DFD5]">

                  {showBuktiIndonesiaKit &&
                    buktiIndonesiaStarterReady &&
                    onInstallBuktiIndonesiaStarterKit && (
                      <div className="px-6 py-4 bg-[#F4EFE6] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="text-xs font-bold text-[#1F4E3D]">
                            {buktiIndonesiaStarterReady.hasBrand &&
                            buktiIndonesiaStarterReady.needsBlueprintUpgrade
                              ? 'Sinkronisasi Blueprint & Visual Earthy · Bukti Indonesia'
                              : 'Starter Kit Resmi · Bukti Indonesia (@buktiindonesia)'}
                          </div>
                          <p className="text-xs text-[#475569] leading-relaxed">
                            Pasang profil <strong>Brand Brain Bukti Indonesia</strong> (Palet{' '}
                            <em>Earthy Nusantara</em> <code>#1F4E3D</code> / <code>#C1633B</code>,
                            segel logo monokrom Krem Pasir, 5 Pilar, 4 Rubrik Signature, guardrail
                            footer koordinat &amp; kredit foto) beserta{' '}
                            <strong>9 Konten Awal Grid 3x3</strong> ke Content Queue.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onInstallBuktiIndonesiaStarterKit(false)}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-[#F4EFE6] bg-[#1F4E3D] hover:bg-[#16362A] rounded-lg whitespace-nowrap transition-colors"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#D9A441]" />
                            <span>
                              {buktiIndonesiaStarterReady.hasBrand &&
                              buktiIndonesiaStarterReady.needsBlueprintUpgrade
                                ? 'Sinkronkan Bukti Indonesia'
                                : buktiIndonesiaStarterReady.hasBrand &&
                                    buktiIndonesiaStarterReady.missingQueueCount > 0
                                  ? `Lengkapi ${buktiIndonesiaStarterReady.missingQueueCount} Konten Grid 3x3`
                                  : 'Pasang Bukti Indonesia + 9 Konten'}
                            </span>
                          </button>
                          {(!buktiIndonesiaStarterReady.hasBrand ||
                            buktiIndonesiaStarterReady.missingQueueCount > 0) && (
                            <button
                              type="button"
                              onClick={() => onInstallBuktiIndonesiaStarterKit(true)}
                              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#1F4E3D] bg-white hover:bg-[#E8D9C0] border border-[#1F4E3D]/30 rounded-lg whitespace-nowrap transition-colors"
                            >
                              <span>Pasang &amp; Buka Content Queue →</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                  {showGarvinoesKit && garvinoesStarterReady && onInstallGarvinoesStarterKit && (
                    <div className="px-6 py-4 bg-[#FAF4EC] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#1F1A17]">
                          {garvinoesStarterReady.hasBrand &&
                          garvinoesStarterReady.needsResearchUpgrade
                            ? 'Upgrade Riset Google Mendalam · GARVINOES Watch Co. (garvinoes.com)'
                            : 'Percontohan Klien Default (Berbasis Riset Google) · GARVINOES Watch Co.'}
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          {garvinoesStarterReady.hasBrand &&
                          garvinoesStarterReady.needsResearchUpgrade ? (
                            <>
                              Perbarui Brand Brain &amp; Artikel Blog Pilar <strong>GARVINOES</strong> dengan data{' '}
                              <strong>Riset Google Mendalam</strong>: klaster Search Intent, ulasan &amp; FAQ pembeli Shopee/Tokopedia (4.8–5.0★), serta tabel perbandingan 5 kompetitor jam kayu lokal.
                            </>
                          ) : (
                            <>
                              Pasang template lengkap <strong>Brand Brain GARVINOES</strong> berbasis riset Google (Keyword Search Intent, Ulasan Pembeli &amp; Peta 5 Kompetitor) beserta{' '}
                              <strong>1 Artikel Blog Pilar SEO</strong> + <strong>3 Konten Relevan</strong> ke Content Queue.
                            </>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInstallGarvinoesStarterKit(false)}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-white bg-[#9A6324] hover:bg-[#7D4F1B] rounded-lg whitespace-nowrap transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#FEF3C7]" />
                          <span>
                            {garvinoesStarterReady.hasBrand &&
                            garvinoesStarterReady.needsResearchUpgrade
                              ? 'Upgrade GARVINOES dengan Data Riset'
                              : 'Pasang GARVINOES + Blog & 3 Konten'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onInstallGarvinoesStarterKit(true)}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#1F1A17] bg-white hover:bg-[#EFE6D8] border border-[#9A6324]/35 rounded-lg whitespace-nowrap transition-colors"
                        >
                          <span>
                            {garvinoesStarterReady.hasBrand &&
                            garvinoesStarterReady.needsResearchUpgrade
                              ? 'Upgrade & Buka Blog di Queue →'
                              : 'Pasang & Buka Content Queue →'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {showMarketeamKit && marketeamStarterReady && onInstallMarketeamStarterKit && (
                    <div className="px-6 py-4 bg-[#FAF6F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#162A47]">
                          {marketeamStarterReady.hasBrand &&
                          marketeamStarterReady.needsEcosystemUpgrade
                            ? 'Update Brand Brain · Sinergi obeeAcademy & Ekosistem MARKETEAM'
                            : 'Brand Brain Resmi · MARKETEAM (MARK · MARKET · TEAM)'}
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          {marketeamStarterReady.hasBrand &&
                          marketeamStarterReady.needsEcosystemUpgrade ? (
                            <>
                              Tambahkan strategi promosi via <strong>obeeAcademy</strong> serta aturan ekosistem produk digital <strong>obeeTools</strong> ke Brand Brain MARKETEAM tanpa menimpa editan Anda.
                            </>
                          ) : (
                            <>
                              Pasang kerangka resmi <strong>Brand Brain MARKETEAM</strong> beserta{' '}
                              <strong>3 Naskah Pin Carousel Pembuka (4:5)</strong> ke Content Queue agar langsung siap diproduksi.
                            </>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInstallMarketeamStarterKit(false)}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg whitespace-nowrap transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#E87D1E]" />
                          <span>
                            {marketeamStarterReady.hasBrand &&
                            marketeamStarterReady.needsEcosystemUpgrade
                              ? 'Terapkan Update Sinergi'
                              : 'Pasang MARKETEAM + 3 Pin'}
                          </span>
                        </button>
                        {(!marketeamStarterReady.hasBrand ||
                          marketeamStarterReady.missingCarouselCount > 0) && (
                          <button
                            type="button"
                            onClick={() => onInstallMarketeamStarterKit(true)}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#EFE7DC] border border-[#162A47]/30 rounded-lg whitespace-nowrap transition-colors"
                          >
                            <span>Pasang &amp; Buka Content Queue →</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {showObeeKit && obeeAcademyStarterReady && onInstallObeeAcademyStarterKit && (
                    <div className="px-6 py-4 bg-[#FFF7EC] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#1F3A5F]">
                          {obeeAcademyStarterReady.hasBrand &&
                          obeeAcademyStarterReady.needsVisualUpgrade
                            ? 'Sinkronisasi Posisi & Visual B2C · obeeAcademy'
                            : 'Starter Kit Resmi · obeeAcademy (@obeeacademy)'}
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          {obeeAcademyStarterReady.hasBrand &&
                          obeeAcademyStarterReady.needsVisualUpgrade ? (
                            <>
                              Perbarui <strong>Bio IG terbaru</strong>, <strong>5 studi kasus Showcase Vault</strong>, aturan bahasa mentor, palet B2C kontras tinggi (<code>#FFF7EC</code> / <code>#1F3A5F</code>), dan masukkan <strong>9 Konten Awal Grid 3x3</strong> ke Content Queue.
                            </>
                          ) : (
                            <>
                              Pasang profil <strong>Brand Brain obeeAcademy</strong> beserta <strong>9 Konten Awal Instagram Grid 3x3</strong> (3 Pin Utama + 6 Konten Pembuka) berstatus <em>In Production</em> ke Content Queue.
                            </>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInstallObeeAcademyStarterKit(false)}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-white bg-[#1F3A5F] hover:bg-[#152A47] rounded-lg whitespace-nowrap transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#F28C28]" />
                          <span>
                            {obeeAcademyStarterReady.hasBrand &&
                            obeeAcademyStarterReady.needsVisualUpgrade
                              ? 'Terapkan Sinkronisasi obeeAcademy'
                              : obeeAcademyStarterReady.hasBrand &&
                                  obeeAcademyStarterReady.missingCarouselCount > 0
                                ? `Lengkapi ${obeeAcademyStarterReady.missingCarouselCount} Konten Grid 3x3`
                                : 'Pasang obeeAcademy + 9 Grid 3x3'}
                          </span>
                        </button>
                        {(!obeeAcademyStarterReady.hasBrand ||
                          obeeAcademyStarterReady.missingCarouselCount > 0) && (
                          <button
                            type="button"
                            onClick={() => onInstallObeeAcademyStarterKit(true)}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#1F3A5F] bg-white hover:bg-[#F3E7D6] border border-[#1F3A5F]/30 rounded-lg whitespace-nowrap transition-colors"
                          >
                            <span>Pasang &amp; Buka Content Queue →</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {showFeedKreatifKit && onInstallFeedKreatifStarterKit && (
                    <div className="px-6 py-4 bg-[#F5EFE8] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#3C1F20]">
                          Starter Kit Siap Pakai · FeedKreatif Editorial Studio
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          Pasang profil <strong>Brand Brain FeedKreatif</strong> beserta{' '}
                          <strong>3 Draft Carousel Pinned (4:5)</strong> ke Content Queue agar siap diproduksi.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInstallFeedKreatifStarterKit(false)}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-white bg-[#3C1F20] hover:bg-[#2A1516] rounded-lg whitespace-nowrap transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#F3BE8B]" />
                          <span>Pasang Brand + 3 Carousel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onInstallFeedKreatifStarterKit(true)}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#3C1F20] bg-white hover:bg-[#EBE2D7] border border-[#3C1F20]/30 rounded-lg whitespace-nowrap transition-colors"
                        >
                          <span>Pasang &amp; Buka Content Queue →</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          );
        })()}

        {isKaidahKerjaBrand(activeBrand) && (
          <div className="px-6 py-3.5 bg-[#F5F4F0] border-b border-[#E6DFD5] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#172B45]">
                Logo Profil Minimalis @kaidahkerja (Siap Upload ke Instagram &amp; Threads)
              </div>
              <p className="text-[11px] text-[#475569]">
                Palet Navy Editorial (<code>#172B45</code> · <code>#F5F4F0</code> ·{' '}
                <code>#F19A38</code>) · Tersedia 2 opsi rasio 1:1 dengan margin aman avatar bulat.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {(
                [
                  {
                    id: 'primary' as const,
                    label: 'Opsi A · Monogram KK',
                    src: KAIDAH_KERJA_LOGO_PRIMARY,
                    fileName: 'kaidahkerja-logo-monogram-kk.jpg',
                  },
                  {
                    id: 'alt' as const,
                    label: 'Opsi B · Ikon Dua Kacamata',
                    src: KAIDAH_KERJA_LOGO_ALT,
                    fileName: 'kaidahkerja-logo-ikon-dua-kacamata.jpg',
                  },
                ] as const
              ).map((opt) => {
                const isActiveLogo = activeBrand.visualIdentity?.logoDataUrl === opt.src;
                return (
                  <div
                    key={opt.id}
                    className={`inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border bg-white ${
                      isActiveLogo ? 'border-[#172B45]' : 'border-[#D9D4C8]'
                    }`}
                  >
                    <img
                      src={opt.src}
                      alt={opt.label}
                      className="w-8 h-8 rounded-full object-cover border border-[#F19A38]/40 shrink-0"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-[#172B45]">{opt.label}</span>
                      {isOwner && onInstallKaidahKerjaStarterKit && !isActiveLogo && (
                        <button
                          type="button"
                          onClick={() => onInstallKaidahKerjaStarterKit(false, opt.id)}
                          className="h-6 px-2 text-[10px] font-semibold text-[#172B45] bg-[#F5F4F0] hover:bg-[#E7E4DC] rounded-md transition-colors"
                        >
                          Pakai
                        </button>
                      )}
                      {isActiveLogo && (
                        <span className="inline-flex items-center gap-0.5 h-6 px-2 text-[10px] font-bold text-[#F5F4F0] bg-[#172B45] rounded-md">
                          <Check className="w-2.5 h-2.5 text-[#F19A38]" />
                          Aktif
                        </span>
                      )}
                      <a
                        href={opt.src}
                        download={opt.fileName}
                        className="inline-flex items-center gap-1 h-6 px-2 text-[10px] font-semibold text-[#172B45] bg-white hover:bg-[#FFF7ED] border border-[#CBD5E1] rounded-md transition-colors"
                      >
                        <Download className="w-2.5 h-2.5 text-[#F19A38]" />
                        Unduh
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {isLaluMahendraBrand(activeBrand) && (
          <div className="px-6 py-3.5 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#162A47]">
                Cover Story Highlight @lalumahendra (4 Ikon Siap Upload ke Instagram)
              </div>
              <p className="text-[11px] text-[#475569]">
                Palet Navy Editorial (<code>#162A47</code> · <code>#FAF6F0</code> ·{' '}
                <code>#E87D1E</code>) · Rasio 1:1 dengan margin aman lingkaran Highlight.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {(
                [
                  {
                    id: 'mulai',
                    label: '1. Mulai Di Sini',
                    src: '/highlights/mulai-di-sini.jpg',
                    fileName: 'highlight-01-mulai-di-sini.jpg',
                  },
                  {
                    id: 'bedah',
                    label: '2. Bedah Kasus',
                    src: '/highlights/bedah-kasus.jpg',
                    fileName: 'highlight-02-bedah-kasus.jpg',
                  },
                  {
                    id: 'studio',
                    label: '3. Studio BTS',
                    src: '/highlights/studio-bts.jpg',
                    fileName: 'highlight-03-studio-bts.jpg',
                  },
                  {
                    id: 'mentoring',
                    label: '4. Mentoring',
                    src: '/highlights/mentoring.jpg',
                    fileName: 'highlight-04-mentoring.jpg',
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-[#D9D4C8] bg-white"
                >
                  <img
                    src={item.src}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-[#E87D1E]/50 shrink-0"
                  />
                  <span className="text-[11px] font-bold text-[#162A47]">{item.label}</span>
                  <a
                    href={item.src}
                    download={item.fileName}
                    className="inline-flex items-center gap-1 h-6 px-2 text-[10px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#FFF7ED] border border-[#CBD5E1] rounded-md transition-colors"
                  >
                    <Download className="w-2.5 h-2.5 text-[#E87D1E]" />
                    Unduh
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isOwner && (
          <div className="px-6 py-3 bg-[#FFFBEB] border-b border-[#FDE68A] text-xs text-[#92400E] leading-relaxed">
            {isViewer ? (
              <span>
                <strong>Mode Viewer (Baca Saja):</strong> Seluruh kolom Brand Brain terkunci. Anda hanya dapat meninjau panduan merek ini.
              </span>
            ) : (
              <span>
                <strong>Mode Asisten / Editor:</strong> Kolom profil inti (Bagian 01–03, hapus brand, &amp; auto-fill URL) dikunci khusus Pemilik Workspace agar panduan merek tidak berubah tanpa izin. Anda tetap dapat memperbarui{' '}
                <strong>Showcase Vault</strong> dan <strong>04. Visual Identity</strong> lalu klik Simpan.
              </span>
            )}
          </div>
        )}

        {/* Full Workspace Backup & Restore Drawer */}
        {showBackupPanel && onExportWorkspaceBackup && onRestoreWorkspaceBackup && (
          <div className="px-6 py-4 bg-[#FFFDF9] border-b-2 border-[#E87D1E]/40 space-y-3.5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[#162A47]">
                  Backup &amp; Pindah Data Workspace (Laptop ↔ HP PWA)
                </h2>
                <p className="text-xs text-[#475569]">
                  Simpan seluruh <strong>{brands.length} Brand Brain</strong> (termasuk Logo &amp; Showcase Vault),{' '}
                  <strong>{workspaceCounts?.queue ?? 0} Content Queue</strong>,{' '}
                  <strong>{workspaceCounts?.campaigns ?? 0} Kampanye</strong>, Kalender 30 Hari, dan profil Webhook ke 1 file <code>.json</code> — aman tanpa token rahasia.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  ref={backupFileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleBackupFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={onExportWorkspaceBackup}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Backup (.json)</span>
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => backupFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Impor File Backup</span>
                  </button>
                )}
              </div>
            </div>

            {backupError && (
              <p className="text-xs font-medium text-[#DF5B42]" role="alert">
                {backupError}
              </p>
            )}

            {pendingRestore && (
              <div className="p-3.5 bg-[#FAF6F0] border border-[#1A7A62]/50 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#162A47] space-y-0.5">
                  <div className="font-bold text-[#1A7A62]">
                    File Backup Siap Dipulihkan ({new Date(pendingRestore.exportedAt).toLocaleString('id-ID')})
                  </div>
                  <div>
                    Berisi <strong>{pendingRestore.brands.length} Brand Brain</strong>,{' '}
                    <strong>{pendingRestore.queue.length} Content Queue</strong>,{' '}
                    <strong>{pendingRestore.campaigns.length} Kampanye</strong>, dan{' '}
                    <strong>{Object.keys(pendingRestore.calendarsByBrand).length} Kalender 30 Hari</strong>.
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreWorkspaceBackup(pendingRestore);
                      setPendingRestore(null);
                      setShowBackupPanel(false);
                    }}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5 text-[#5EEAD4]" />
                    <span>Terapkan Restore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingRestore(null)}
                    className="h-8 px-2.5 text-xs font-semibold text-[#475569] bg-white border border-[#DDD4C7] rounded-lg hover:text-[#162A47]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Profile Selector Strip */}
        <div className="px-6 py-3.5 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {brands.map((b) => {
              const active = b.id === activeBrand.id;
              const personal = isPersonalBrand(b);
              const community = isCommunityBrand(b);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBrand(b.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#162A47] text-white'
                      : 'bg-white text-[#162A47] border border-[#DDD4C7] hover:bg-[#F2EAE0]'
                  }`}
                >
                  {personal && (
                    <User
                      className={`w-3 h-3 shrink-0 ${active ? 'text-[#F59E3F]' : 'text-[#E87D1E]'}`}
                    />
                  )}
                  {community && (
                    <Users
                      className={`w-3 h-3 shrink-0 ${active ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'}`}
                    />
                  )}
                  <span>{b.brandName}</span>
                </button>
              );
            })}
          </div>

          {isOwner && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
              <span>Muat contoh cepat:</span>
              {BRAND_BRAIN_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadPreset(preset)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A7A62] hover:text-[#14634F] hover:underline whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{preset.brandName}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Auto-Ingest Brand Brain from Website / Social Media Panel (Owner only) */}
        {isOwner && (
        <div className="p-6 bg-white border-b border-[#E6DFD5] space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Globe className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-[#162A47]">
                  Auto-Ingest Brand Brain dari Website / Media Sosial
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Mendukung URL website, Linktree, marketplace, serta akun Instagram/TikTok. Untuk media sosial, AI otomatis beralih ke riset Google Search publik dan dapat diperkuat dengan Bio & contoh caption.
                </p>
              </div>
            </div>

            {!detectedSocialPlatform && (
              <button
                type="button"
                onClick={() => setShowSocialSnippetBox((prev) => !prev)}
                className="text-xs font-semibold text-[#1A7A62] hover:text-[#14634F] hover:underline whitespace-nowrap shrink-0 self-start"
              >
                {showSocialSnippetBox
                  ? 'Sembunyikan Bio & Caption'
                  : '+ Tempel Bio / Contoh Caption'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#162A47]">Jenis akun yang diekstrak:</span>
            <div className="inline-flex flex-wrap p-0.5 bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg">
              <button
                type="button"
                disabled={isIngesting}
                onClick={() => setIngestBrandMode('business')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                  ingestBrandMode === 'business'
                    ? 'bg-[#162A47] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>Akun Bisnis / Brand</span>
              </button>
              <button
                type="button"
                disabled={isIngesting}
                onClick={() => setIngestBrandMode('personal')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                  ingestBrandMode === 'personal'
                    ? 'bg-[#E87D1E] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Personal Brand</span>
              </button>
              <button
                type="button"
                disabled={isIngesting}
                onClick={() => setIngestBrandMode('community')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                  ingestBrandMode === 'community'
                    ? 'bg-[#1A7A62] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Komunitas / Organisasi</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-9">
              <label htmlFor="ingest-brand-url" className="block text-xs font-semibold text-[#475569] mb-1">
                {ingestBrandMode === 'personal'
                  ? 'URL Profil Media Sosial Personal (mis. Instagram / LinkedIn / Website Pribadi)'
                  : ingestBrandMode === 'community'
                  ? 'URL Website atau Profil Media Sosial Komunitas / Organisasi'
                  : 'URL Website atau Profil Media Sosial Brand Utama'}
              </label>
              <input
                id="ingest-brand-url"
                type="text"
                disabled={isIngesting}
                value={ingestBrandUrl}
                onChange={(e) => setIngestBrandUrl(e.target.value)}
                placeholder={
                  ingestBrandMode === 'personal'
                    ? 'https://www.instagram.com/lalumahendra/ atau https://linkedin.com/in/namaanda'
                    : ingestBrandMode === 'community'
                    ? 'https://www.instagram.com/gekrafsbatu/ atau website resmi organisasi'
                    : 'https://brandanda.com atau https://instagram.com/brandanda'
                }
                className="w-full h-10 px-3 text-sm text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#1A7A62] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="button"
                disabled={!canRunIngest}
                onClick={handleUrlIngest}
                className="w-full inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                {isIngesting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menganalisis...</span>
                  </>
                ) : (
                  <span>Ekstrak &amp; Diferensiasi</span>
                )}
              </button>
            </div>
          </div>

          {/* Dynamic Multi-Competitor Links Manager (up to 8 links) */}
          <div className="p-3.5 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ingest-comp-draft" className="text-xs font-semibold text-[#162A47]">
                Daftar Link Kompetitor untuk Analisis Diferensiasi (Opsional, maks. 8 link)
              </label>
              <span className="font-mono text-xs text-[#64748B] tabular-nums">
                {competitorUrlList.length} / 8 kompetitor
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="ingest-comp-draft"
                type="text"
                disabled={isIngesting || competitorUrlList.length >= 8}
                value={competitorDraftUrl}
                onChange={(e) => setCompetitorDraftUrl(e.target.value)}
                onKeyDown={handleCompetitorKeyDown}
                placeholder="Tempel link website, Instagram, atau TikTok kompetitor lalu klik + Tambah (bisa tempel beberapa sekaligus pisah koma)"
                className="flex-1 h-9 px-3 text-xs sm:text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                disabled={
                  isIngesting ||
                  competitorUrlList.length >= 8 ||
                  !competitorDraftUrl.trim()
                }
                onClick={() => handleAddCompetitorUrls()}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kompetitor</span>
              </button>
            </div>

            {competitorUrlList.length > 0 && (
              <div className="divide-y divide-[#E6DFD5] bg-white border border-[#E6DFD5] rounded-lg overflow-hidden">
                {competitorUrlList.map((url, idx) => {
                  const platform = detectSocialPlatformName(url) ?? 'Website';
                  return (
                    <div
                      key={`${url}-${idx}`}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#1A7A62] shrink-0">
                          [{platform}]
                        </span>
                        <span className="text-[#162A47] truncate">{url}</span>
                      </div>
                      <button
                        type="button"
                        disabled={isIngesting}
                        onClick={() => handleRemoveCompetitorUrl(idx)}
                        aria-label={`Hapus kompetitor ${idx + 1}`}
                        className="p-1 text-[#64748B] hover:text-[#DF5B42] rounded transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {detectedSocialPlatform && (
            <div className="px-3.5 py-2.5 bg-[#FFF8F1] border border-[#E87D1E]/60 rounded-lg text-xs text-[#162A47] leading-relaxed">
              <strong className="text-[#D26D14]">
                Link {detectedSocialPlatform} terdeteksi (Sangat Disarankan Isi Bio/Info Produk):
              </strong>{' '}
              {detectedSocialPlatform} membatasi pembacaan bio &amp; postingan secara otomatis oleh server luar. Tempel <strong>Bio profil + 1–2 kalimat jenis produk</strong> (mis. produk utama, bahan, harga) di kotak bawah agar AI tidak salah menebak kategori bisnis dari nama akun.
            </div>
          )}

          {snippetBoxVisible && (
            <div>
              <label
                htmlFor="ingest-social-snippet"
                className="block text-xs font-semibold text-[#162A47] mb-1"
              >
                {detectedSocialPlatform
                  ? `Bio Profil & Info Produk Singkat (Sangat Disarankan untuk ${detectedSocialPlatform})`
                  : 'Bio Profil & 2–3 Contoh Caption / Info Produk (Opsional — bisa dipakai meski tanpa website)'}
              </label>
              <textarea
                ref={socialSnippetRef}
                id="ingest-social-snippet"
                rows={3}
                disabled={isIngesting}
                value={ingestSocialSnippet}
                onChange={(e) => setIngestSocialSnippet(e.target.value)}
                placeholder="Contoh: Teh celup herbal bunga rosella & bunga telang 100% alami tanpa pengawet, isi 15 tea bag Rp35.000. Tempel juga bio IG atau 1–2 contoh caption terbaik Anda..."
                className={`w-full px-3 py-2 text-xs sm:text-sm text-[#162A47] rounded-lg focus:bg-white focus:border-[#1A7A62] focus:outline-none leading-relaxed ${
                  detectedSocialPlatform && !ingestSocialSnippet.trim()
                    ? 'bg-white border-2 border-[#E87D1E]/75'
                    : 'bg-[#FAF6F0]/60 border border-[#DDD4C7]'
                }`}
              />
            </div>
          )}

          {/* Multimodal Website Screenshot Uploader (Alur 1: 1-4 Screenshot) */}
          <div
            onPaste={handleScreenshotPaste}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingScreenshot(true);
            }}
            onDragLeave={() => setIsDraggingScreenshot(false)}
            onDrop={handleScreenshotDrop}
            className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
              isDraggingScreenshot
                ? 'border-indigo-500 bg-indigo-50/70'
                : 'border-[#DDD4C7] bg-[#FAF6F0]/55'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#162A47]">
                  Screenshot Tampilan Website / Landing Page (Opsional, 1–4 gambar — Audit Visual 3 Detik Pertama)
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Unggah, tarik-lepas, atau tekan <strong>Ctrl+V / Cmd+V</strong> di area ini (Hero Desktop, Hero Mobile, Harga/Produk, atau Landing Page) agar AI membaca URL + visual halaman secara bersamaan.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={screenshotInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    e.target.value = '';
                    void handleIngestScreenshotFiles(files);
                  }}
                />
                <button
                  type="button"
                  disabled={isIngesting || ingestScreenshots.length >= 4}
                  onClick={() => screenshotInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#EAF4F0] border border-[#DDD4C7] rounded-lg disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 text-[#1A7A62]" />
                  <span>Unggah Screenshot ({ingestScreenshots.length}/4)</span>
                </button>
              </div>
            </div>

            {ingestScreenshots.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {ingestScreenshots.map((img, idx) => (
                  <div
                    key={img.id}
                    className="relative group rounded-lg border border-[#DDD4C7] bg-white overflow-hidden"
                  >
                    <img
                      src={img.dataUrl}
                      alt={img.label}
                      className="h-24 w-full object-cover object-top"
                    />
                    <div className="px-2 py-1 flex items-center justify-between gap-1 text-[10px] text-[#475569] bg-white border-t border-[#EFE9DF]">
                      <span className="truncate font-medium">
                        {idx + 1}. {img.label}
                      </span>
                      <span className="shrink-0 font-mono text-[#94A3B8]">{img.sizeKb}KB</span>
                    </div>
                    <button
                      type="button"
                      disabled={isIngesting}
                      onClick={() =>
                        setIngestScreenshots((prev) => prev.filter((item) => item.id !== img.id))
                      }
                      aria-label="Hapus screenshot"
                      className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/75 text-white hover:bg-rose-600 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs text-[#475569]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-semibold text-[#162A47]">Target simpan hasil ekstraksi:</span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="ingest-target-mode"
                  checked={ingestTargetMode === 'new'}
                  onChange={() => setIngestTargetMode('new')}
                  disabled={isIngesting}
                  className="accent-[#1A7A62]"
                />
                <span>Buat profil brand baru &amp; langsung aktifkan</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="ingest-target-mode"
                  checked={ingestTargetMode === 'overwrite'}
                  onChange={() => setIngestTargetMode('overwrite')}
                  disabled={isIngesting}
                  className="accent-[#1A7A62]"
                />
                <span>Timpa profil aktif ({activeBrand.brandName})</span>
              </label>
            </div>
          </div>

          {/* Visual Audit Report Preview + 1-Click Apply to Active Brand Brain */}
          {pendingUrlAudit?.visualAudit && (
            <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/50 via-white to-emerald-50/30 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-100 pb-3.5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      Audit Visual &amp; Value Proposition · {pendingUrlAudit.brandName}
                    </span>
                    <span className="rounded-md bg-white border border-indigo-200 px-2 py-0.5 text-xs font-bold text-indigo-800">
                      Skor Kesiapan VP: {pendingUrlAudit.visualAudit.readinessScore}/100
                    </span>
                    {pendingUrlAudit.visualAudit.analyzedScreenshotsCount > 0 && (
                      <span className="text-[11px] font-medium text-emerald-700">
                        ({pendingUrlAudit.visualAudit.analyzedScreenshotsCount} screenshot dianalisis)
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                    <strong>Audit 3 Detik Pertama:</strong>{' '}
                    {pendingUrlAudit.visualAudit.first3SecondsVisualAudit}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      applyExtractedUrlAuditToBrandBrain(pendingUrlAudit);
                      setTimeout(
                        () =>
                          vpArchitectSectionRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          }),
                        120
                      );
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FEF08A]" />
                    <span>Terapkan ke Brand Brain Aktif</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingUrlAudit(null)}
                    className="h-9 px-2.5 text-xs font-medium text-slate-500 hover:text-slate-800"
                  >
                    Tutup
                  </button>
                </div>
              </div>

              {/* 5 Pillars Score Grid */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                {pendingUrlAudit.visualAudit.pillarScores.map((pillar, idx) => (
                  <div
                    key={`${pillar.pillar}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Pilar {idx + 1}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          pillar.score >= 75
                            ? 'bg-emerald-50 text-emerald-700'
                            : pillar.score >= 50
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {pillar.score}/100
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#162A47] leading-snug">
                      {pillar.pillar}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{pillar.verdict}</p>
                    <p className="text-[11px] font-medium text-indigo-700 leading-relaxed">
                      Saran: {pillar.fixAction}
                    </p>
                  </div>
                ))}
              </div>

              {/* Cliché Copy Detector */}
              {pendingUrlAudit.visualAudit.clicheAndUnmeasuredCopyFindings.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs">
                  <p className="font-bold text-amber-900">
                    Deteksi Kalimat Klise / Klaim Tidak Terukur
                  </p>
                  <ul className="mt-1 space-y-1 text-[11px] text-amber-950 list-disc pl-4">
                    {pendingUrlAudit.visualAudit.clicheAndUnmeasuredCopyFindings.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Before -> After Revision Table */}
              {pendingUrlAudit.visualAudit.beforeAfterRevisions.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[#162A47]">
                        <th className="py-2 px-3 font-bold">Area</th>
                        <th className="py-2 px-3 font-bold text-rose-700">Sebelum (Lemah/Klise)</th>
                        <th className="py-2 px-3 font-bold text-emerald-700">Sesudah (VP Tajam)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pendingUrlAudit.visualAudit.beforeAfterRevisions.map((rev, idx) => (
                        <tr key={idx} className="align-top">
                          <td className="py-2 px-3 font-semibold text-[#162A47] whitespace-nowrap">
                            {rev.area}
                          </td>
                          <td className="py-2 px-3 text-rose-800/90">{rev.beforeText}</td>
                          <td className="py-2 px-3 text-emerald-900 font-medium">
                            {rev.afterText}
                            {rev.whyBetter && (
                              <div className="mt-0.5 text-[10px] font-normal text-slate-500">
                                Alasan: {rev.whyBetter}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {ingestResultBanner && ingestResultBanner.brandId === activeBrand.id && (() => {
            const isLimitedWarning =
              ingestResultBanner.notes.includes('DATA MEDIA SOSIAL TERBATAS') ||
              ingestResultBanner.notes.includes('DATA_PUBLIK_TERBATAS');
            return (
              <div
                className={`p-3.5 rounded-lg text-xs text-[#162A47] space-y-2 border ${
                  isLimitedWarning
                    ? 'bg-[#FFF8F1] border-[#E87D1E]/70'
                    : 'bg-[#FAF6F0] border-[#1A7A62]/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`font-semibold ${isLimitedWarning ? 'text-[#D26D14]' : 'text-[#1A7A62]'}`}>
                    {isLimitedWarning
                      ? `Data publik terbatas untuk ${ingestResultBanner.brandName} — lengkapi Bio/Info Produk agar hasil akurat`
                      : `Berhasil diterapkan & disimpan ke profil aktif: ${ingestResultBanner.brandName}`}
                  </p>
                  <div className="flex items-center gap-3">
                    {isLimitedWarning && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowSocialSnippetBox(true);
                          setIngestTargetMode('overwrite');
                          setTimeout(() => socialSnippetRef.current?.focus(), 50);
                        }}
                        className="text-xs font-semibold text-[#D26D14] hover:underline whitespace-nowrap"
                      >
                        Isi Bio &amp; Ekstrak Ulang
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#162A47] hover:text-[#1A7A62] underline whitespace-nowrap"
                    >
                      <span>Lihat Data 01–03 di Bawah</span>
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-[#334155] leading-relaxed">
                  <strong className="text-[#162A47]">Ringkasan Ekstraksi:</strong>{' '}
                  {ingestResultBanner.notes}
                </p>
              </div>
            );
          })()}

          {ingestError && (
            <p className="text-xs font-medium text-[#DF5B42]" role="alert">
              {ingestError}
            </p>
          )}
        </div>
        )}

        {/* PDF Company Profile / Brandbook Importer (Owner Only) */}
        {isOwner && (
          <BrandDocumentIngestPanel
            activeBrand={activeBrand}
            brandMode={brandMode}
            defaultLanguage={defaultLanguage}
            currentDocsCount={knowledgeDocs.length}
            onApplyResult={handleApplyDocumentIngest}
            onApplyVisualIdentity={handleApplyVisualFromDocument}
            onJumpToKnowledgeBase={() =>
              knowledgeBaseSectionRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              })
            }
          />
        )}

        {/* Deep Google Search Intent & Market Research (Owner Only — Works on Existing & New Brand Brains) */}
        {isOwner && (
          <BrandDeepResearchPanel
            draftBrand={draftPreview}
            defaultLanguage={defaultLanguage}
            currentDocsCount={knowledgeDocs.length}
            onApplyResearch={handleApplyDeepResearch}
            onJumpToKnowledgeBase={() =>
              knowledgeBaseSectionRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              })
            }
          />
        )}

        {/* Value Proposition Architect & 4 Titik Temu Pembeli (Visible to all roles) */}
        <div ref={vpArchitectSectionRef} className="p-6 bg-white border-b border-[#E6DFD5]">
          <BrandVpArchitectSection
            architecture={valuePropositionArchitecture}
            onNotify={onNotify}
          />
        </div>

        {showJsonPreview && (
          <div className="p-6 bg-[#F7F3EC] border-b border-[#E6DFD5]">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-sm font-semibold text-[#162A47]">
                Live Brand Brain JSON Payload
              </h2>
              <span className="font-mono text-xs text-[#64748B]">
                Injeksi otomatis ke semua agen AI
              </span>
            </div>
            <pre className="p-4 bg-white border border-[#E6DFD5] rounded-xl text-xs font-mono text-[#162A47] overflow-x-auto leading-relaxed">
              {JSON.stringify(
                {
                  ...draftPreview,
                  visualIdentity: draftPreview.visualIdentity
                    ? {
                        ...draftPreview.visualIdentity,
                        logoDataUrl: draftPreview.visualIdentity.logoDataUrl
                          ? '[Logo PNG terpasang]'
                          : undefined,
                      }
                    : undefined,
                },
                null,
                2
              )}
            </pre>
          </div>
        )}

        <form ref={formSectionRef} onSubmit={handleSave} className="divide-y divide-[#E6DFD5]">
          {/* Section 1 */}
          <div className="p-6 space-y-5">
            <fieldset disabled={isCoreLocked} className={isCoreLocked ? 'space-y-5 opacity-75' : 'space-y-5'}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-7 h-1.5 rounded-full bg-[#1A7A62]" />
                <div>
                  <h2 className="text-base font-bold text-[#162A47]">
                    {brandMode === 'personal'
                      ? '01. Identitas Personal Brand & Sudut Pandang Founder'
                      : brandMode === 'community'
                      ? '01. Identitas Komunitas / Organisasi & Misi Gerakan'
                      : '01. Identitas Merek & Proposisi Nilai'}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {brandMode === 'personal'
                      ? 'Semua agen AI otomatis menulis dengan sudut pandang orang pertama (storytelling founder/kreator) tanpa nada hard-selling kaku.'
                      : brandMode === 'community'
                      ? 'Semua agen AI otomatis memakai suara kolektif ("Kami/Kita") yang inklusif, menonjolkan program, kolaborasi & dampak ekosistem tanpa nada jualan.'
                      : 'Detail produk dan USP menjadi landasan utama untuk sudut pandang iklan dan copywriting.'}
                  </p>
                </div>
              </div>

              {/* Account Mode Switcher: Business vs Personal vs Community */}
              <div className="inline-flex flex-wrap p-1 bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setBrandMode('business')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    brandMode === 'business'
                      ? 'bg-[#162A47] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Mode Bisnis</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrandMode('personal')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    brandMode === 'personal'
                      ? 'bg-[#E87D1E] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Mode Personal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrandMode('community')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    brandMode === 'community'
                      ? 'bg-[#1A7A62] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Mode Komunitas</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="bb-name" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  {brandMode === 'personal'
                    ? 'Nama Personal / Akun'
                    : brandMode === 'community'
                    ? 'Nama Komunitas / Organisasi'
                    : 'Nama Brand'}
                </label>
                <input
                  id="bb-name"
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder={
                    brandMode === 'personal'
                      ? 'Contoh: Lalu Mahendra'
                      : brandMode === 'community'
                      ? 'Contoh: Gekrafs Batu'
                      : 'Contoh: NusaSkin Lab'
                  }
                  className="w-full h-10 px-3.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="bb-niche" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  {brandMode === 'personal'
                    ? 'Bidang Keahlian / Niche Personal'
                    : brandMode === 'community'
                    ? 'Bidang Gerakan / Ekosistem'
                    : 'Industri / Niche'}
                </label>
                <input
                  id="bb-niche"
                  type="text"
                  required
                  value={industryNiche}
                  onChange={(e) => setIndustryNiche(e.target.value)}
                  placeholder={
                    brandMode === 'personal'
                      ? 'Contoh: Creative Direction, Fotografi Komersial & Ekosistem UMKM'
                      : brandMode === 'community'
                      ? 'Contoh: Ekonomi Kreatif, Event & Pemberdayaan Pelaku Lokal'
                      : 'Contoh: Skincare Barrier Repair Lokal (DTC)'
                  }
                  className="w-full h-10 px-3.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>
            </div>

            {brandMode === 'personal' && (
              <div className="p-4 sm:p-5 bg-[#FFF9F2] border border-[#E87D1E]/45 rounded-xl space-y-4">
                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-[#E87D1E] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-[#162A47]">
                      Pengaturan Sudut Pandang Personal Brand (Founder / Kreator)
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Otomatis menerapkan komposisi 40% cerita balik layar, 30% opini &amp; insight industri, 20% perjalanan founder/komunitas, dan 10% soft-mention ke bisnis Anda.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="bb-personal-role"
                      className="block text-xs font-semibold text-[#162A47] mb-1"
                    >
                      Peran / Posisi Utama Anda
                    </label>
                    <input
                      id="bb-personal-role"
                      type="text"
                      value={personalRoleTitle}
                      onChange={(e) => setPersonalRoleTitle(e.target.value)}
                      placeholder="Contoh: Founder @obeecreatives & Creative Director"
                      className="w-full h-9 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-[#162A47] mb-1">
                      Kata Ganti Orang Pertama di Konten
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'aku', label: 'Aku' },
                          { id: 'saya', label: 'Saya' },
                          { id: 'gua', label: 'Gua' },
                          { id: 'I', label: 'I (EN)' },
                        ] as Array<{ id: PersonalPronoun; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPersonalPronoun(opt.id)}
                          className={`h-9 text-xs font-semibold rounded-lg border transition-colors ${
                            personalPronoun === opt.id
                              ? 'bg-[#162A47] text-white border-[#162A47]'
                              : 'bg-white text-[#475569] border-[#DDD4C7] hover:border-[#E87D1E]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="bb-personal-biz"
                      className="block text-xs font-semibold text-[#162A47] mb-1"
                    >
                      Bisnis / Karya Terafiliasi (Soft-Mention Opsional)
                    </label>
                    <input
                      id="bb-personal-biz"
                      type="text"
                      value={personalAffiliatedBusiness}
                      onChange={(e) => setPersonalAffiliatedBusiness(e.target.value)}
                      placeholder="Contoh: @obeecreatives (www.obeecreatives.com)"
                      className="w-full h-9 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bb-personal-signoff"
                      className="block text-xs font-semibold text-[#162A47] mb-1"
                    >
                      Gaya Penutup / Ajakan Diskusi (Opsional)
                    </label>
                    <input
                      id="bb-personal-signoff"
                      type="text"
                      value={personalSignatureSignOff}
                      onChange={(e) => setPersonalSignatureSignOff(e.target.value)}
                      placeholder="Contoh: Kalau di bidangmu gimana? Tulis di komentar ya."
                      className="w-full h-9 px-3 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bb-personal-pillars"
                    className="block text-xs font-semibold text-[#162A47] mb-1"
                  >
                    Pilar Cerita Personal (1 topik per baris)
                  </label>
                  <textarea
                    id="bb-personal-pillars"
                    rows={3}
                    value={personalStoryPillarsText}
                    onChange={(e) => setPersonalStoryPillarsText(e.target.value)}
                    placeholder="Behind-the-scenes proyek komersial&#10;Opini jujur seputar industri kreatif & UMKM&#10;Cerita perjalanan founder & kolaborasi komunitas"
                    className="w-full px-3 py-2 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                  />
                </div>
              </div>
            )}

            {brandMode === 'community' && (
              <div className="p-4 bg-[#F0FBF7] border border-[#1A7A62]/40 rounded-xl flex items-start gap-2.5">
                <Users className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#162A47]">
                    Mode Komunitas / Organisasi Aktif
                  </h3>
                  <p className="text-xs text-[#334155] mt-0.5 leading-relaxed">
                    Seluruh agen AI otomatis beralih ke suara kolektif yang hangat &amp; inklusif (<strong>&ldquo;Kami / Kita&rdquo;</strong>), memprioritaskan <strong>program, agenda event, sorotan anggota/pelaku lokal, kolaborasi &amp; dampak nyata</strong>, serta memakai CTA partisipasi (daftar, hadir, gabung, kolaborasi) tanpa bahasa jualan komersial.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="bb-product" className="block text-sm font-medium text-[#162A47] mb-1.5">
                {brandMode === 'personal'
                  ? 'Keahlian, Karya & Pengalaman Utama yang Dibagikan'
                  : brandMode === 'community'
                  ? 'Program, Agenda & Kegiatan Utama Komunitas'
                  : 'Detail Produk / Layanan & Harga'}
              </label>
              <textarea
                id="bb-product"
                rows={3}
                required
                value={productDetails}
                onChange={(e) => setProductDetails(e.target.value)}
                placeholder={
                  brandMode === 'personal'
                    ? 'Jelaskan latar belakang Anda, proyek/karya yang biasa dikerjakan, topik yang Anda kuasai, serta nilai yang ingin dibagikan ke audiens...'
                    : brandMode === 'community'
                    ? 'Jelaskan program kerja, agenda rutin, workshop, festival/event, subsektor binaan, atau layanan dukungan anggota yang dijalankan organisasi...'
                    : 'Jelaskan fitur utama, kemasan/paket, sertifikasi, kisaran harga, dan manfaat utama...'
                }
                className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
              />
            </div>

            <div>
              <label htmlFor="bb-usp" className="block text-sm font-medium text-[#162A47] mb-1.5">
                {brandMode === 'personal'
                  ? 'Sudut Pandang Unik / Personal Positioning'
                  : brandMode === 'community'
                  ? 'Misi Bersama, Dampak & Nilai Ekosistem'
                  : 'Unique Selling Proposition (USP)'}
              </label>
              <textarea
                id="bb-usp"
                rows={2}
                required
                value={usp}
                onChange={(e) => setUsp(e.target.value)}
                placeholder={
                  brandMode === 'personal'
                    ? 'Apa ciri khas pemikiran, pengalaman lapangan, atau sudut pandang Anda yang membuat audiens percaya dan ingin mengikuti?'
                    : brandMode === 'community'
                    ? 'Apa visi bersama, kekuatan jejaring, atau dampak nyata yang membuat anggota, mitra, dan masyarakat bangga bergabung?'
                    : 'Apa keunggulan paling nyata yang membedakan produk Anda dari kompetitor?'
                }
                className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
              />
            </div>
            </fieldset>

            {/* Showcase Vault: Real Portfolio & Case Studies Bank (Optional) */}
            <fieldset disabled={isViewer} className={isViewer ? 'opacity-75' : ''}>
            <div className="p-4 sm:p-5 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-xl space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <FolderKanban className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-[#162A47]">
                      Showcase Vault — Bank Proyek &amp; Portofolio Nyata (Opsional)
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Catat proyek nyata, klien, atau studi kasus lapangan Anda. Semua agen AI (Kalender, Copy, Script YouTube, Artikel) otomatis memakai fakta nyata ini agar naskah tidak generik.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {showcaseProjects.length} / 12 proyek
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                <div className="md:col-span-3">
                  <label htmlFor="bb-proj-name" className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Nama Proyek / Karya
                  </label>
                  <input
                    id="bb-proj-name"
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="Mis. Foto Katalog Kopi"
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-3">
                  <label htmlFor="bb-proj-client" className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Klien / Konteks
                  </label>
                  <input
                    id="bb-proj-client"
                    type="text"
                    value={newProjectClient}
                    onChange={(e) => setNewProjectClient(e.target.value)}
                    placeholder="Mis. UMKM F&B Mataram"
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-4">
                  <label htmlFor="bb-proj-angle" className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Cerita / Hasil / Angle Menarik
                  </label>
                  <input
                    id="bb-proj-angle"
                    type="text"
                    value={newProjectAngle}
                    onChange={(e) => setNewProjectAngle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddShowcaseProject();
                      }
                    }}
                    placeholder="Mis. Redesign foto produk menaikkan konversi DM 2x"
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <button
                    type="button"
                    disabled={!newProjectName.trim() || showcaseProjects.length >= 12}
                    onClick={handleAddShowcaseProject}
                    className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-45 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah</span>
                  </button>
                </div>
              </div>

              {showcaseProjects.length > 0 && (
                <div className="divide-y divide-[#E6DFD5] bg-white border border-[#E6DFD5] rounded-lg overflow-hidden">
                  {showcaseProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#162A47]">{proj.projectName}</span>
                          <span className="text-[#1A7A62] font-semibold">· {proj.clientOrContext}</span>
                        </div>
                        <p className="text-[#475569] leading-relaxed">{proj.visualHook}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveShowcaseProject(proj.id)}
                        aria-label={`Hapus proyek ${proj.projectName}`}
                        className="p-1 text-[#64748B] hover:text-[#DF5B42] rounded shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            </fieldset>

            {/* Character Assets: Consistent Human / Talent Identity Lock (Optional) */}
            <BrandCharacterAssetsSection
              brand={buildDraftBrand()}
              characters={characterAssets}
              language={defaultLanguage}
              disabled={isViewer}
              onChangeCharacters={handleChangeCharacterAssets}
              onNotify={onNotify}
            />
          </div>

          {/* Section 2 */}
          <fieldset disabled={isCoreLocked} className={`divide-y divide-[#E6DFD5] ${isCoreLocked ? 'opacity-75' : ''}`}>
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="w-7 h-1.5 rounded-full bg-[#E87D1E]" />
              <div>
                <h2 className="text-base font-bold text-[#162A47]">
                  {brandMode === 'community'
                    ? '02. Anggota, Mitra & Ekosistem Rujukan'
                    : '02. Target Audiens & Peta Kompetitor'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {brandMode === 'community'
                    ? 'Dipakai langsung oleh seluruh agen AI untuk menyusun pesan yang relevan bagi anggota, kolaborator, dan masyarakat sasaran.'
                    : 'Dipakai langsung oleh Market Researcher & Performance Ads Specialist untuk menyusun persona dan targeting.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="bb-demo" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  {brandMode === 'community'
                    ? 'Profil Anggota, Pelaku & Masyarakat Sasaran'
                    : 'Demografi Audiens'}
                </label>
                <textarea
                  id="bb-demo"
                  rows={2}
                  value={demographics}
                  onChange={(e) => setDemographics(e.target.value)}
                  placeholder={
                    brandMode === 'community'
                      ? 'Wilayah, rentang usia, subsektor pelaku kreatif/UMKM, pelajar, atau mitra potensial...'
                      : 'Usia, lokasi, profesi, segmen ekonomi...'
                  }
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="bb-psycho" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  {brandMode === 'community'
                    ? 'Nilai, Motivasi & Minat Partisipasi'
                    : 'Psikografi & Kebiasaan Belanja'}
                </label>
                <textarea
                  id="bb-psycho"
                  rows={2}
                  value={psychographics}
                  onChange={(e) => setPsychographics(e.target.value)}
                  placeholder="Nilai yang dianut, keraguan utama, preferensi konten..."
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="bb-pains" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  {brandMode === 'community'
                    ? 'Tantangan Utama Anggota / Ekosistem (1 poin per baris)'
                    : 'Core Pain Points (1 poin per baris)'}
                </label>
                <textarea
                  id="bb-pains"
                  rows={4}
                  value={painPointsText}
                  onChange={(e) => setPainPointsText(e.target.value)}
                  placeholder="Masalah utama 1&#10;Masalah utama 2&#10;Masalah utama 3"
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                />
              </div>

              <div>
                <label htmlFor="bb-comp" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  {brandMode === 'community'
                    ? 'Organisasi / Ekosistem Rujukan & Mitra Sejajar (pisahkan koma)'
                    : 'Kompetitor Utama (pisahkan dengan koma)'}
                </label>
                <textarea
                  id="bb-comp"
                  rows={4}
                  value={competitorsText}
                  onChange={(e) => setCompetitorsText(e.target.value)}
                  placeholder={
                    brandMode === 'community'
                      ? 'Contoh: Gekrafs Pusat, Komunitas Kreatif Kota Lain, Forum UMKM Daerah'
                      : 'Kompetitor A, Kompetitor B, https://kompetitor.com'
                  }
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none leading-relaxed"
                />
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="w-7 h-1.5 rounded-full bg-[#1A7A62]" />
              <div>
                <h2 className="text-base font-bold text-[#162A47]">
                  03. Tone of Voice & Aturan Bahasa
                </h2>
                <p className="text-xs text-[#64748B]">
                  Mengunci gaya penulisan Copywriter, Ads Specialist, dan SEO Writer agar tidak terdengar kaku atau generik.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2">
                <label htmlFor="bb-tone" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Karakter Suara Merek (Tone of Voice)
                </label>
                <textarea
                  id="bb-tone"
                  rows={2}
                  value={toneStyle}
                  onChange={(e) => setToneStyle(e.target.value)}
                  placeholder="Contoh: Cerdas, hangat, berbasis data, langsung ke solusi"
                  className="w-full px-3.5 py-2 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none resize-y leading-relaxed"
                />
              </div>

              <div>
                <span className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Bahasa Output Default
                </span>
                <div className="flex items-center gap-1 p-1 bg-[#F7F3EC] border border-[#E6DFD5] rounded-lg h-10">
                  <button
                    type="button"
                    onClick={() => setDefaultLanguage('id')}
                    className={`flex-1 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      defaultLanguage === 'id'
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    Bahasa Indonesia
                  </button>
                  <button
                    type="button"
                    onClick={() => setDefaultLanguage('en')}
                    className={`flex-1 h-8 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      defaultLanguage === 'en'
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="bb-do" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Panduan Wajib Dipakai (1 poin per baris)
                </label>
                <textarea
                  id="bb-do"
                  rows={3}
                  value={doUseText}
                  onChange={(e) => setDoUseText(e.target.value)}
                  placeholder="Gunakan angka spesifik&#10;Bahasa percakapan natural"
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="bb-avoid" className="block text-sm font-medium text-[#162A47] mb-1.5">
                  Kata Pantangan / Dilarang (pisahkan koma)
                </label>
                <textarea
                  id="bb-avoid"
                  rows={3}
                  value={avoidWordsText}
                  onChange={(e) => setAvoidWordsText(e.target.value)}
                  placeholder="Ajaib, Instan 1 malam, 100% pasti"
                  className="w-full px-3.5 py-2.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>
            </div>
          </div>
          </fieldset>

          {/* Section 4: Visual Identity & Brand Guideline per Client */}
          <fieldset disabled={isViewer} className={isViewer ? 'opacity-75' : ''}>
          <div className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-7 h-1.5 rounded-full bg-[#E87D1E]" />
                <div>
                  <h2 className="text-base font-bold text-[#162A47]">
                    04. Visual Identity &amp; Brand Guideline (Poster per Klien)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Atur palet warna, logo, tipografi, gaya layout, dan handle watermark khusus klien ini. Otomatis diterapkan saat membuat kartu poster di Visual Studio Content Queue.
                  </p>
                </div>
              </div>
            </div>

            {/* AI Visual Identity Assistant (2 Modes: Existing Feed Screenshot vs New Brand Recommender) */}
            <div className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[#162A47]">
                    Asisten Visual Identity AI (Otomatis untuk Akun Lama maupun Akun Baru)
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Pilih kondisi akun klien Anda di bawah untuk mengisi palet warna, tipografi, dan layout secara otomatis.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#DDD4C7] rounded-lg self-start shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setVisualAiTab('extract');
                      setVisualAiError(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      visualAiTab === 'extract'
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Ekstrak Screenshot IG / Poster</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVisualAiTab('recommend');
                      setVisualAiError(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      visualAiTab === 'recommend'
                        ? 'bg-[#162A47] text-white'
                        : 'text-[#475569] hover:text-[#162A47]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Rekomendasi Akun Baru AI</span>
                  </button>
                </div>
              </div>

              {visualAiTab === 'extract' && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-white border border-dashed border-[#CBD5E1] rounded-lg">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#162A47]">
                        Kondisi 1 — Akun Sudah Punya Visual Identity (mis. @gekrafsbatu)
                      </div>
                      <p className="text-xs text-[#64748B]">
                        Unggah 1–3 screenshot grid profil Instagram/TikTok atau contoh poster yang sudah tayang. AI Vision akan membaca warna HEX dominan, aksen, tipografi, dan gaya layoutnya.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <label
                        className={`inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg cursor-pointer whitespace-nowrap ${
                          refScreenshots.length >= 3 || isExtractingVisual
                            ? 'opacity-50 pointer-events-none'
                            : ''
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {refScreenshots.length > 0
                            ? `Tambah Gambar (${refScreenshots.length}/3)`
                            : 'Pilih Screenshot / Poster'}
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp"
                          disabled={refScreenshots.length >= 3 || isExtractingVisual}
                          onChange={handleReferenceScreenshotsUpload}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        disabled={refScreenshots.length === 0 || isExtractingVisual}
                        onClick={handleExtractVisualFromScreenshots}
                        className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {isExtractingVisual ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Menganalisis...</span>
                          </>
                        ) : (
                          <>
                            <Camera className="w-3.5 h-3.5" />
                            <span>Ekstrak Visual AI</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {refScreenshots.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3">
                      {refScreenshots.map((src, idx) => (
                        <div
                          key={idx}
                          className="relative w-20 h-20 rounded-lg overflow-hidden border border-[#DDD4C7] bg-white shadow-xs"
                        >
                          <img
                            src={src}
                            alt={`Referensi visual ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            disabled={isExtractingVisual}
                            onClick={() =>
                              setRefScreenshots((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Hapus gambar referensi ${idx + 1}`}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#162A47]/85 text-white flex items-center justify-center hover:bg-[#DF5B42]"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {visualExtractResult && (
                    <div className="p-3.5 bg-white border border-[#1A7A62]/45 rounded-lg text-xs space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#1A7A62]">
                          Hasil Ekstraksi Visual Diterapkan ke Pratinjau
                        </span>
                        <span className="font-mono text-[11px] text-[#475569]">
                          {labelFontStyle(visualExtractResult.fontStyle)} ·{' '}
                          {labelLayoutStyle(visualExtractResult.layoutStyle)}
                          {visualExtractResult.detectedHandle
                            ? ` · ${visualExtractResult.detectedHandle}`
                            : ''}
                        </span>
                      </div>
                      <p className="text-[#162A47] font-medium leading-relaxed">
                        {visualExtractResult.styleSummary}
                      </p>
                      <p className="text-[#475569] leading-relaxed">
                        {visualExtractResult.rationale}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {visualAiTab === 'recommend' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                    <div className="md:col-span-9">
                      <label
                        htmlFor="bb-vis-pref"
                        className="block text-xs font-semibold text-[#162A47] mb-1"
                      >
                        Kondisi 2 — Akun Baru: Arahan Gaya Visual (Opsional)
                      </label>
                      <input
                        id="bb-vis-pref"
                        type="text"
                        disabled={isRecommendingVisual}
                        value={visualStyleDirection}
                        onChange={(e) => setVisualStyleDirection(e.target.value)}
                        placeholder="Contoh: Natural hangat & elegan, atau Enerjik untuk anak muda kreatif (kosongkan agar AI tentukan dari Brand Brain)"
                        className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <button
                        type="button"
                        disabled={isRecommendingVisual || !brandName.trim()}
                        onClick={handleGenerateVisualRecommendations}
                        className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {isRecommendingVisual ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Merancang...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Buat 3 Konsep Visual AI</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {visualRecsResult && (
                    <div className="space-y-3">
                      {visualRecsResult.brandPositioningNote && (
                        <p className="text-xs text-[#334155] leading-relaxed">
                          <strong className="text-[#162A47]">Arahan Strategis Visual:</strong>{' '}
                          {visualRecsResult.brandPositioningNote}
                        </p>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {visualRecsResult.options.map((opt, idx) => (
                          <div
                            key={`${opt.conceptName}-${idx}`}
                            className="p-3.5 bg-white border border-[#E6DFD5] rounded-xl flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-2">
                              <div
                                className="h-14 rounded-lg p-2.5 flex items-end justify-between border border-black/5"
                                style={{
                                  background: `linear-gradient(135deg, ${opt.primaryColor}, ${opt.secondaryColor})`,
                                  color: opt.textColor,
                                }}
                              >
                                <span className="text-xs font-bold leading-tight line-clamp-1">
                                  {opt.conceptName}
                                </span>
                                <span
                                  className="px-2 py-0.5 rounded text-[10px] font-bold shrink-0"
                                  style={{
                                    backgroundColor: opt.accentColor,
                                    color: getPreviewContrastText(opt.accentColor),
                                  }}
                                >
                                  CTA
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[#475569]">
                                <span>{labelFontStyle(opt.fontStyle)}</span>
                                <span>·</span>
                                <span>{labelLayoutStyle(opt.layoutStyle)}</span>
                              </div>

                              {opt.moodKeywords.length > 0 && (
                                <div className="text-[11px] font-semibold text-[#1A7A62]">
                                  {opt.moodKeywords.join(' · ')}
                                </div>
                              )}

                              <p className="text-xs text-[#475569] leading-relaxed">
                                {opt.rationale}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleApplyVisualRecommendation(opt)}
                              className="w-full h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#233D63] rounded-lg transition-colors"
                            >
                              Terapkan Konsep Ini
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {visualAiError && (
                <p className="text-xs font-semibold text-[#DF5B42]" role="alert">
                  {visualAiError}
                </p>
              )}
            </div>

            {/* 1-Click Visual Presets */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                <Palette className="w-3.5 h-3.5 text-[#1A7A62]" />
                <span>Preset Palet Cepat (1 Klik):</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {BRAND_VISUAL_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setVisualIdentity((prev) => ({
                        ...prev,
                        ...preset.identity,
                      }))
                    }
                    className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors"
                    title={preset.description}
                  >
                    <span className="inline-flex items-center -space-x-1">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: preset.identity.primaryColor }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: preset.identity.accentColor }}
                      />
                    </span>
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 8 columns: Controls */}
              <div className="lg:col-span-8 space-y-5">
                {/* 4 Color Pickers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(
                    [
                      {
                        key: 'primaryColor' as const,
                        label: 'Warna Latar Utama',
                        id: 'bb-vis-primary',
                      },
                      {
                        key: 'secondaryColor' as const,
                        label: 'Warna Gradasi / Sekunder',
                        id: 'bb-vis-secondary',
                      },
                      {
                        key: 'accentColor' as const,
                        label: 'Warna Aksen & Tombol CTA',
                        id: 'bb-vis-accent',
                      },
                      {
                        key: 'textColor' as const,
                        label: 'Warna Teks Utama',
                        id: 'bb-vis-text',
                      },
                    ] as const
                  ).map((field) => {
                    const safeVal = sanitizeHexColor(
                      visualIdentity[field.key],
                      DEFAULT_BRAND_VISUAL_IDENTITY[field.key]
                    );
                    return (
                      <div key={field.key}>
                        <label
                          htmlFor={field.id}
                          className="block text-xs font-semibold text-[#162A47] mb-1.5"
                        >
                          {field.label}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            aria-label={`Pilih ${field.label}`}
                            value={safeVal}
                            onChange={(e) =>
                              setVisualIdentity((prev) => ({
                                ...prev,
                                [field.key]: e.target.value.toUpperCase(),
                              }))
                            }
                            className="w-10 h-10 p-1 bg-white border border-[#DDD4C7] rounded-lg cursor-pointer shrink-0"
                          />
                          <input
                            id={field.id}
                            type="text"
                            maxLength={7}
                            value={visualIdentity[field.key]}
                            onChange={(e) =>
                              setVisualIdentity((prev) => ({
                                ...prev,
                                [field.key]: e.target.value.toUpperCase(),
                              }))
                            }
                            placeholder="#162A47"
                            className="flex-1 h-10 px-3 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Typography & Layout */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="bb-vis-font"
                      className="block text-xs font-semibold text-[#162A47] mb-1.5"
                    >
                      Gaya Tipografi Poster
                    </label>
                    <select
                      id="bb-vis-font"
                      value={visualIdentity.fontStyle}
                      onChange={(e) =>
                        setVisualIdentity((prev) => ({
                          ...prev,
                          fontStyle: e.target.value as VisualFontStyle,
                        }))
                      }
                      className="w-full h-10 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                    >
                      {VISUAL_FONT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="bb-vis-layout"
                      className="block text-xs font-semibold text-[#162A47] mb-1.5"
                    >
                      Gaya Layout Kartu Visual
                    </label>
                    <select
                      id="bb-vis-layout"
                      value={visualIdentity.layoutStyle}
                      onChange={(e) =>
                        setVisualIdentity((prev) => ({
                          ...prev,
                          layoutStyle: e.target.value as VisualLayoutStyle,
                        }))
                      }
                      className="w-full h-10 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                    >
                      <option value="editorial-card">
                        Editorial Card (Rata Kiri + Aksen Geometris)
                      </option>
                      <option value="minimal-frame">
                        Minimal Frame (Bingkai Halus &amp; Simetris Tengah)
                      </option>
                      <option value="bold-split">
                        Bold Split (Header Blok Aksen + Headline Tegas)
                      </option>
                    </select>
                  </div>
                </div>

                {/* Logo Upload & Watermark Handle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <span className="block text-xs font-semibold text-[#162A47] mb-1.5">
                      Logo Klien (PNG Transparan / JPG / WebP)
                    </span>
                    <div className="flex items-center gap-3 p-2.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
                      {visualIdentity.logoDataUrl ? (
                        <div className="w-11 h-11 rounded-md border border-[#DDD4C7] bg-white flex items-center justify-center p-1 shrink-0 overflow-hidden">
                          <img
                            src={visualIdentity.logoDataUrl}
                            alt={`Logo ${brandName}`}
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-md border border-dashed border-[#CBD5E1] bg-white flex items-center justify-center text-[10px] font-mono text-[#94A3B8] shrink-0">
                          LOGO
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{visualIdentity.logoDataUrl ? 'Ganti Logo' : 'Unggah Logo'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleLogoUpload}
                            className="hidden"
                          />
                        </label>
                        {visualIdentity.logoDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setVisualIdentity((prev) => ({ ...prev, logoDataUrl: undefined }))
                            }
                            className="text-xs font-semibold text-[#DF5B42] hover:underline"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                    {logoUploadError && (
                      <p className="text-xs font-medium text-[#DF5B42] mt-1" role="alert">
                        {logoUploadError}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bb-vis-handle"
                      className="block text-xs font-semibold text-[#162A47] mb-1.5"
                    >
                      Watermark / Handle Akun di Poster
                    </label>
                    <input
                      id="bb-vis-handle"
                      type="text"
                      value={visualIdentity.watermarkHandle || ''}
                      onChange={(e) =>
                        setVisualIdentity((prev) => ({
                          ...prev,
                          watermarkHandle: e.target.value,
                        }))
                      }
                      placeholder="Contoh: @sawetu.botanica"
                      className="w-full h-10 px-3 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                    />
                    <p className="text-[11px] text-[#64748B] mt-1">
                      Otomatis muncul di bagian bawah setiap poster klien ini.
                    </p>
                  </div>
                </div>

                {/* Link Folder / Template Canva Brand (Opsional) */}
                <div className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="bb-vis-canva-url"
                      className="text-xs font-semibold text-[#162A47]"
                    >
                      Link Folder / Template Canva Brand (Opsional)
                    </label>
                    {sanitizeCanvaUrl(visualIdentity.canvaWorkspaceUrl) && (
                      <a
                        href={sanitizeCanvaUrl(visualIdentity.canvaWorkspaceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B21B6] hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Tes Buka Canva</span>
                      </a>
                    )}
                  </div>
                  <input
                    id="bb-vis-canva-url"
                    type="url"
                    value={visualIdentity.canvaWorkspaceUrl || ''}
                    onChange={(e) =>
                      setVisualIdentity((prev) => ({
                        ...prev,
                        canvaWorkspaceUrl: e.target.value,
                      }))
                    }
                    placeholder="Contoh: https://www.canva.com/folder/... atau link template Canva Pro brand ini"
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#7C3AED] focus:outline-none"
                  />
                  <p className="text-[11px] text-[#64748B] leading-relaxed">
                    Saat klik <strong>Buat di Canva</strong> di Visual Studio, link ini otomatis dibuka memakai sesi akun Canva yang sedang login di browser Anda (kosongkan untuk membuka beranda Canva langsung).
                  </p>
                </div>

                {/* Folder Pustaka Google Drive (Per Brand) */}
                {(() => {
                  void driveTargetVersion;
                  const activeBrandLabel = brandName.trim() || activeBrand.brandName;
                  const driveTarget = resolvePreferredBrandDriveTarget(activeBrandLabel);
                  const liveParsedId = brandDriveLinkInput.trim()
                    ? parseDriveFolderId(brandDriveLinkInput)
                    : null;

                  return (
                    <div className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <FolderOpen className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold text-[#162A47]">
                                Folder Pustaka Google Drive
                              </span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-[#DDD4C7] text-[#1A7A62]">
                                {driveTarget.isBrandSubfolder
                                  ? `Subfolder: ${driveTarget.folderName}`
                                  : `Root: ${driveTarget.folderName}`}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#64748B] mt-0.5 truncate">
                              ID:{' '}
                              <span className="font-mono text-[#162A47]">
                                {driveTarget.folderId}
                              </span>{' '}
                              · Dipakai otomatis di Media Vault &amp; AI Photo Prompt Director.
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <a
                            href={driveTarget.folderUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-[#1A7A62]" />
                            <span>Buka Folder Pustaka</span>
                          </a>
                          {!isViewer && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowBrandDriveEditor((prev) => !prev);
                                setBrandDriveError(null);
                                if (!showBrandDriveEditor) {
                                  setBrandDriveLinkInput(driveTarget.folderUrl);
                                  setBrandDriveLabelInput(
                                    driveTarget.isBrandSubfolder
                                      ? driveTarget.folderName
                                      : activeBrandLabel
                                  );
                                }
                              }}
                              className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#1A7A62] bg-white hover:bg-[#ECFDF5] border border-[#1A7A62]/30 rounded-md transition-colors"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              <span>{showBrandDriveEditor ? 'Tutup' : 'Atur Link Folder'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {showBrandDriveEditor && !isViewer && (
                        <div className="pt-2.5 border-t border-[#E6DFD5] space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input
                              type="text"
                              value={brandDriveLabelInput}
                              onChange={(e) => setBrandDriveLabelInput(e.target.value)}
                              placeholder={`Label folder (mis: ${activeBrandLabel})`}
                              className="sm:col-span-4 h-9 px-2.5 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={brandDriveLinkInput}
                              onChange={(e) => {
                                setBrandDriveLinkInput(e.target.value);
                                setBrandDriveError(null);
                              }}
                              placeholder="Tempel link folder Google Drive atau ID folder..."
                              className="sm:col-span-6 h-9 px-2.5 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#1A7A62] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const parsed = parseDriveFolderId(brandDriveLinkInput);
                                if (!parsed) {
                                  setBrandDriveError(
                                    'Link/ID folder Drive tidak valid. Tempel link drive.google.com/drive/folders/...'
                                  );
                                  return;
                                }
                                const label =
                                  brandDriveLabelInput.trim() || activeBrandLabel || 'Folder Brand';
                                upsertSavedDriveFolder(parsed, label);
                                rememberBrandSubfolder(
                                  DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
                                  activeBrandLabel,
                                  { id: parsed, name: label }
                                );
                                onSyncDriveFolderId?.(parsed);
                                setDriveTargetVersion((v) => v + 1);
                                setShowBrandDriveEditor(false);
                                setBrandDriveError(null);
                                onNotify(
                                  `Folder Pustaka "${label}" (ID: ${parsed}) terhubung ke Brand Brain ${activeBrandLabel}.`
                                );
                              }}
                              className="sm:col-span-2 h-9 px-3 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14624E] rounded-md transition-colors"
                            >
                              Simpan Link
                            </button>
                          </div>
                          {liveParsedId && (
                            <p className="text-[11px] text-[#1A7A62] font-mono">
                              ✓ Konversi otomatis ID Folder: {liveParsedId}
                            </p>
                          )}
                          {brandDriveError && (
                            <p className="text-[11px] text-[#DF5B42] font-medium">
                              {brandDriveError}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Right 4 columns: Live Mini Poster Identity Preview */}
              <div className="lg:col-span-4 space-y-2">
                <span className="block text-xs font-semibold text-[#475569]">
                  Pratinjau Identitas Poster Klien
                </span>
                {(() => {
                  const pBg1 = sanitizeHexColor(
                    visualIdentity.primaryColor,
                    DEFAULT_BRAND_VISUAL_IDENTITY.primaryColor
                  );
                  const pBg2 = sanitizeHexColor(
                    visualIdentity.secondaryColor,
                    DEFAULT_BRAND_VISUAL_IDENTITY.secondaryColor
                  );
                  const pAccent = sanitizeHexColor(
                    visualIdentity.accentColor,
                    DEFAULT_BRAND_VISUAL_IDENTITY.accentColor
                  );
                  const pText = sanitizeHexColor(
                    visualIdentity.textColor,
                    DEFAULT_BRAND_VISUAL_IDENTITY.textColor
                  );
                  const pCtaText = getPreviewContrastText(pAccent);
                  const isMinimal = visualIdentity.layoutStyle === 'minimal-frame';
                  const isBoldSplit = visualIdentity.layoutStyle === 'bold-split';
                  const headingFontFamily = getVisualFontOption(visualIdentity.fontStyle).headingFamily;

                  return (
                    <div
                      className="rounded-xl overflow-hidden border border-[#DDD4C7] shadow-xs aspect-square flex flex-col justify-between relative"
                      style={{
                        background: `linear-gradient(145deg, ${pBg1}, ${pBg2})`,
                        color: pText,
                      }}
                    >
                      {isBoldSplit && (
                        <div
                          className="px-4 py-2.5 flex items-center justify-between gap-2"
                          style={{ backgroundColor: pAccent, color: pCtaText }}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {visualIdentity.logoDataUrl && (
                              <img
                                src={visualIdentity.logoDataUrl}
                                alt=""
                                className="h-5 w-auto max-w-[44px] object-contain"
                              />
                            )}
                            <span className="text-[11px] font-bold truncate">
                              {brandName || 'Nama Brand'}
                            </span>
                          </div>
                          <span className="font-mono text-[9px] uppercase tracking-wider opacity-90">
                            PROMO
                          </span>
                        </div>
                      )}

                      <div
                        className={`flex-1 flex flex-col justify-between p-5 ${
                          isMinimal ? 'm-3 border rounded-md text-center items-center' : ''
                        }`}
                        style={isMinimal ? { borderColor: `${pAccent}88` } : undefined}
                      >
                        {!isBoldSplit && (
                          <div
                            className={`flex items-center gap-2 w-full ${
                              isMinimal ? 'justify-center flex-col' : 'justify-between'
                            }`}
                          >
                            <div
                              className={`flex items-center gap-2 ${
                                isMinimal ? 'flex-col' : ''
                              }`}
                            >
                              {visualIdentity.logoDataUrl ? (
                                <img
                                  src={visualIdentity.logoDataUrl}
                                  alt=""
                                  className="h-6 w-auto max-w-[68px] object-contain"
                                />
                              ) : (
                                <span
                                  className="block w-8 h-1 rounded-full"
                                  style={{ backgroundColor: pAccent }}
                                />
                              )}
                              <span className="text-xs font-bold tracking-wide">
                                {brandName || 'Nama Brand'}
                              </span>
                            </div>
                            {!isMinimal && (
                              <span
                                className="font-mono text-[9px] px-2 py-0.5 rounded font-semibold"
                                style={{
                                  backgroundColor: `${pAccent}33`,
                                  color: pText,
                                }}
                              >
                                INSTAGRAM
                              </span>
                            )}
                          </div>
                        )}

                        <div
                          className={`space-y-2 my-auto py-3 ${
                            isBoldSplit ? 'border-l-4 pl-3' : ''
                          }`}
                          style={isBoldSplit ? { borderColor: pAccent } : undefined}
                        >
                          <div
                            className={`text-lg leading-tight font-bold ${
                              visualIdentity.fontStyle === 'bold-promo' ||
                              visualIdentity.fontStyle === 'cinema-condensed'
                                ? 'uppercase tracking-tight'
                                : ''
                            }`}
                            style={{ fontFamily: headingFontFamily }}
                          >
                            Contoh Headline Konten {brandName || 'Klien'}
                          </div>
                          {isMinimal && (
                            <span
                              className="block w-10 h-0.5 mx-auto"
                              style={{ backgroundColor: pAccent }}
                            />
                          )}
                          <p className="text-[11px] opacity-80 leading-relaxed line-clamp-2">
                            {usp ||
                              'Proposisi nilai utama klien akan tampil selaras dengan brand guideline ini.'}
                          </p>
                        </div>

                        <div
                          className={`flex items-center gap-2 w-full ${
                            isMinimal ? 'flex-col' : 'justify-between'
                          }`}
                        >
                          <span
                            className="inline-block px-3 py-1.5 rounded-md text-[11px] font-bold"
                            style={{ backgroundColor: pAccent, color: pCtaText }}
                          >
                            Pelajari Selengkapnya
                          </span>
                          <span className="font-mono text-[10px] opacity-75 truncate">
                            {visualIdentity.watermarkHandle || `@${(brandName || 'brand').toLowerCase().replace(/\s+/g, '')}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
          </fieldset>

          {/* 06. Brand Knowledge Base (Company Profile, Brandbook & Official Docs) */}
          <div ref={knowledgeBaseSectionRef}>
            <BrandKnowledgeBaseSection
              docs={knowledgeDocs}
              isLocked={isCoreLocked}
              onAddManualDoc={handleAddManualKnowledgeDoc}
              onRemoveDoc={handleRemoveKnowledgeDoc}
            />
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 bg-[#FAF6F0] flex flex-wrap items-center justify-between gap-3">
            <div>
              {isOwner && brands.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteBrand(activeBrand.id);
                    onNotify(`Profil "${activeBrand.brandName}" dihapus.`);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DF5B42] hover:underline whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Profil Ini</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-[#64748B] tabular-nums hidden sm:inline">
                Diperbarui: {new Date(activeBrand.updatedAt).toLocaleString('id-ID')}
              </span>
              {!isViewer && (
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {justSaved ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Tersimpan</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>{isOwner ? 'Simpan Brand Brain' : 'Simpan Showcase & Visual'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </form>
      </section>

      {showBusinessMachineModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0E1C31]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowBusinessMachineModal(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-[#E6DFD5] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#162A47] px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Briefcase className="w-4 h-4 text-[#99F6E4] shrink-0" />
                <h3 className="text-sm font-bold text-white truncate">
                  Atur URL obee Business Machine
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBusinessMachineModal(false)}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center"
                aria-label="Tutup pengaturan URL"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-[#475569] leading-relaxed">
                Tombol <strong>Buat Produk Digital (Business Machine)</strong> akan mengirim konteks Brand Brain aktif lewat parameter URL (<code>brand</code>, <code>niche</code>, <code>audience</code>, <code>usp</code>, <code>painPoints</code>, <code>tone</code>) ke URL di bawah ini.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#162A47] mb-1">
                  URL Aplikasi obee Business Machine
                </label>
                <input
                  type="url"
                  value={businessMachineUrlDraft}
                  onChange={(e) => {
                    setBusinessMachineUrlDraft(e.target.value);
                    setBusinessMachineUrlError(null);
                  }}
                  placeholder={DEFAULT_BUSINESS_MACHINE_URL}
                  className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs font-mono text-[#162A47] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
                />
                {businessMachineUrlError && (
                  <p className="text-[11px] text-[#B91C1C] mt-1 font-medium">
                    {businessMachineUrlError}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setBusinessMachineUrlDraft(DEFAULT_BUSINESS_MACHINE_URL);
                    setBusinessMachineUrlError(null);
                  }}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#162A47]"
                >
                  Reset Default
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBusinessMachineModal(false)}
                    className="h-8 px-3 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const normalized = normalizeBusinessMachineUrl(businessMachineUrlDraft);
                      if (!normalized) {
                        setBusinessMachineUrlError('Masukkan URL http:// atau https:// yang valid.');
                        return;
                      }
                      const saved = saveBusinessMachineUrl(normalized);
                      setBusinessMachineUrl(saved);
                      setShowBusinessMachineModal(false);
                      onNotify(`URL obee Business Machine disimpan: ${saved}`);
                    }}
                    className="h-8 px-3.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-xs font-semibold text-white"
                  >
                    Simpan URL
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
