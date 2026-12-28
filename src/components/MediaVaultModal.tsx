import {
  Camera,
  Check,
  ChevronRight,
  Cloud,
  Copy,
  ExternalLink,
  Folder,
  FolderOpen,
  HardDrive,
  Layers,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { requestDrivePhotoRecommendations, uploadQueueVisualMedia } from '../lib/apiClient';
import {
  deleteCloudMediaVaultAsset,
  subscribeCloudMediaVault,
  upsertCloudMediaVaultAsset,
} from '../lib/cloudSync';
import {
  buildDriveFolderUrl,
  DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
  DEFAULT_GOOGLE_DRIVE_FOLDER_URL,
  DriveApiDisabledError,
  DriveAuthExpiredError,
  fetchDriveImageAsMediaAsset,
  fetchDriveThumbnailBlobUrl,
  findMatchingBrandSubfolder,
  listDriveFolderContents,
  listDriveFolderImagesDeep,
  loadSavedDriveFolderId,
  loadSavedDriveFolders,
  parseDriveFolderId,
  rememberBrandSubfolder,
  removeSavedDriveFolder,
  renameSavedDriveFolderIfGeneric,
  saveDriveFolderId,
  updateSavedDriveFolder,
  upsertSavedDriveFolder,
  type DriveFolderContents,
  type DriveImageItem,
  type DriveIndexedImageItem,
  type SavedDriveFolder,
} from '../lib/googleDriveAssets';
import {
  clearGoogleDriveToken,
  getGoogleDriveAccessToken,
  getGoogleDriveCurrentUser,
  initGoogleDriveAuth,
  parseGoogleAuthError,
  signInGoogleDrive,
  signOutGoogleDrive,
  type GoogleAuthErrorDetail,
} from '../lib/googleDriveAuth';
import {
  deleteMediaVaultAsset,
  listMediaVaultAssets,
  MEDIA_VAULT_CATEGORIES,
  processPhotoFileForVault,
  saveMediaVaultAssets,
  type MediaVaultAsset,
  type MediaVaultCategory,
} from '../lib/mediaVault';
import type {
  DrivePhotoContentContext,
  DrivePhotoRecommendOutput,
} from '../shared/marketingTypes';

interface MediaVaultModalProps {
  brandName: string;
  allowedBrandNames?: string[];
  cloudWorkspaceId?: string | null;
  onSyncDriveFolderId?: (folderId: string) => void;
  targetLabel: string;
  carouselSlideCount?: number;
  contentContext?: DrivePhotoContentContext;
  onSelectPhoto: (asset: MediaVaultAsset) => void;
  onFillCarouselSlides?: (assets: MediaVaultAsset[]) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

function DriveThumbImg({
  file,
  accessToken,
}: {
  file: DriveImageItem;
  accessToken: string | null;
}) {
  const [src, setSrc] = useState<string | null>(file.thumbnailLink || null);
  const [fallbackTried, setFallbackTried] = useState(false);

  useEffect(() => {
    setSrc(file.thumbnailLink || null);
    setFallbackTried(false);
  }, [file.id, file.thumbnailLink]);

  useEffect(() => {
    if (!src && accessToken && !fallbackTried) {
      let active = true;
      setFallbackTried(true);
      fetchDriveThumbnailBlobUrl(accessToken, file.id).then((blobUrl) => {
        if (active && blobUrl) setSrc(blobUrl);
      });
      return () => {
        active = false;
      };
    }
  }, [src, accessToken, fallbackTried, file.id]);

  if (!src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#EFE8DD] text-[#64748B] gap-1">
        <Camera className="w-5 h-5 opacity-60" />
        <span className="text-[10px] font-mono">Pratinjau</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={file.name}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!fallbackTried && accessToken) {
          setFallbackTried(true);
          fetchDriveThumbnailBlobUrl(accessToken, file.id).then((blobUrl) => {
            setSrc(blobUrl);
          });
        } else {
          setSrc(null);
        }
      }}
      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
    />
  );
}

export function MediaVaultModal({
  brandName,
  allowedBrandNames,
  cloudWorkspaceId,
  onSyncDriveFolderId,
  targetLabel,
  carouselSlideCount,
  contentContext,
  onSelectPhoto,
  onFillCarouselSlides,
  onNotify,
  onClose,
}: MediaVaultModalProps) {
  const isCloudVaultEnabled = Boolean(cloudWorkspaceId);
  const [sourceTab, setSourceTab] = useState<'drive' | 'local'>('drive');

  // Cloud / Local Media Vault state
  const [assets, setAssets] = useState<MediaVaultAsset[]>([]);
  const [unsyncedLocalAssets, setUnsyncedLocalAssets] = useState<MediaVaultAsset[]>([]);
  const [isSyncingLocalToCloud, setIsSyncingLocalToCloud] = useState(false);
  const [syncLocalProgress, setSyncLocalProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [isLoadingLocal, setIsLoadingLocal] = useState(true);
  const [isUploadingLocal, setIsUploadingLocal] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<MediaVaultCategory>('Mengajar');
  const [filterCategory, setFilterCategory] = useState<'Semua' | MediaVaultCategory>('Semua');
  const [brandScope, setBrandScope] = useState<'all' | 'brand'>('all');
  const migratedWorkspaceRef = useRef<string | null>(null);

  // Google Drive state
  const [driveToken, setDriveToken] = useState<string | null>(() => getGoogleDriveAccessToken());
  const [driveUserEmail, setDriveUserEmail] = useState<string | null>(
    () => getGoogleDriveCurrentUser()?.email ?? null
  );
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getGoogleDriveAccessToken());
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [rootFolderId, setRootFolderId] = useState<string>(() => loadSavedDriveFolderId());
  const [savedFolders, setSavedFolders] = useState<SavedDriveFolder[]>(() =>
    loadSavedDriveFolders()
  );
  const [folderPath, setFolderPath] = useState<Array<{ id: string; name: string }>>([]);
  const [folderContents, setFolderContents] = useState<DriveFolderContents | null>(null);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveSearch, setDriveSearch] = useState('');
  const [editingFolderUrl, setEditingFolderUrl] = useState(false);
  const [newFolderLabelDraft, setNewFolderLabelDraft] = useState('');
  const [newFolderUrlDraft, setNewFolderUrlDraft] = useState('');
  const [editingSavedId, setEditingSavedId] = useState<string | null>(null);
  const [editSavedLabelDraft, setEditSavedLabelDraft] = useState('');
  const [editSavedUrlDraft, setEditSavedUrlDraft] = useState('');
  const [autoMatchedSubfolderName, setAutoMatchedSubfolderName] = useState<string | null>(null);
  const autoEnteredRootRef = useRef<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [autoFillProgress, setAutoFillProgress] = useState<{ done: number; total: number } | null>(
    null
  );

  // AI Smart Photo Picker state
  const [aiRecommendPhase, setAiRecommendPhase] = useState<null | 'scanning' | 'analyzing'>(null);
  const [aiRecommendation, setAiRecommendation] = useState<DrivePhotoRecommendOutput | null>(null);
  const [aiIndexedFilesMap, setAiIndexedFilesMap] = useState<Record<string, DriveIndexedImageItem>>(
    {}
  );

  const [error, setError] = useState<string | null>(null);
  const [driveApiEnableUrl, setDriveApiEnableUrl] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<GoogleAuthErrorDetail | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);

  // Load Media Vault assets (Real-time Cloud Sync when signed in, local IndexedDB fallback when signed out)
  useEffect(() => {
    let active = true;
    setIsLoadingLocal(true);

    if (cloudWorkspaceId) {
      const targetWs = cloudWorkspaceId;
      const unsub = subscribeCloudMediaVault(
        targetWs,
        (cloudList) => {
          if (!active) return;
          setAssets(cloudList);
          setIsLoadingLocal(false);

          // Inspect any remaining local IndexedDB photos not yet in Cloud Vault
          void (async () => {
            try {
              const localList = await listMediaVaultAssets();
              const existingIds = new Set(cloudList.map((a) => a.id));
              const pendingLocal = localList.filter(
                (a) => !existingIds.has(a.id) && Boolean(a.dataUrl)
              );
              if (active) {
                setUnsyncedLocalAssets(pendingLocal);
              }

              // One-time automatic migration of up to 10 pending local photos on first open
              if (migratedWorkspaceRef.current !== targetWs && pendingLocal.length > 0) {
                migratedWorkspaceRef.current = targetWs;
                const batch = pendingLocal.slice(0, 10);
                let migratedCount = 0;
                const stillPending: MediaVaultAsset[] = [...pendingLocal];

                for (const localAsset of batch) {
                  try {
                    let hostedUrl = localAsset.dataUrl;
                    if (hostedUrl.startsWith('data:')) {
                      const uploaded = await uploadQueueVisualMedia({
                        dataUrl: hostedUrl,
                        aspectRatio: '4:5',
                      });
                      hostedUrl = uploaded.data?.imageUrl || '';
                    }
                    if (!hostedUrl) continue;
                    await upsertCloudMediaVaultAsset(targetWs, {
                      id: localAsset.id,
                      brandName: localAsset.brandName,
                      label: localAsset.label,
                      category: localAsset.category,
                      imageUrl: hostedUrl,
                      thumbUrl: hostedUrl,
                      width: localAsset.width,
                      height: localAsset.height,
                    });
                    migratedCount += 1;
                    const idx = stillPending.findIndex((p) => p.id === localAsset.id);
                    if (idx !== -1) stillPending.splice(idx, 1);
                  } catch {
                    // keep in stillPending so user can retry via 1-click button
                  }
                }
                if (active) {
                  setUnsyncedLocalAssets(stillPending);
                  if (migratedCount > 0) {
                    onNotify(
                      `${migratedCount} foto dari perangkat ini otomatis disinkronkan ke Pustaka Cloud.`
                    );
                  }
                }
              }
            } catch {
              // ignore local vault inspection errors
            }
          })();
        },
        () => {
          if (!active) return;
          // Fallback to local IndexedDB if cloud subscription fails
          void listMediaVaultAssets().then((localList) => {
            if (active) {
              setAssets(localList);
              setUnsyncedLocalAssets([]);
              setIsLoadingLocal(false);
            }
          });
        }
      );
      return () => {
        active = false;
        unsub();
      };
    }

    listMediaVaultAssets().then((list) => {
      if (active) {
        setAssets(list);
        setUnsyncedLocalAssets([]);
        setIsLoadingLocal(false);
      }
    });
    return () => {
      active = false;
    };
  }, [cloudWorkspaceId, onNotify]);

  // Listen to Firebase Google Auth state
  useEffect(() => {
    const unsubscribe = initGoogleDriveAuth(
      (user, token) => {
        setDriveToken(token);
        setDriveUserEmail(user.email || user.displayName || 'Akun Google');
        setNeedsAuth(false);
      },
      () => {
        setDriveToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  // ESC closes modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeDriveFolderId =
    folderPath.length > 0 ? folderPath[folderPath.length - 1].id : rootFolderId;

  const loadDriveFolder = useCallback(
    async (
      folderIdToLoad: string,
      tokenOverride?: string | null,
      options?: { allowAutoEnterBrand?: boolean }
    ) => {
      const token = tokenOverride ?? driveToken ?? getGoogleDriveAccessToken();
      if (!token) {
        setNeedsAuth(true);
        return;
      }
      setIsLoadingDrive(true);
      setError(null);
      setDriveApiEnableUrl(null);
      try {
        const contents = await listDriveFolderContents(token, folderIdToLoad);

        // If this is the active root folder, refresh generic saved label & remember all brand subfolders
        if (folderIdToLoad === rootFolderId) {
          setSavedFolders(renameSavedDriveFolderIfGeneric(rootFolderId, contents.folderName));

          if (contents.subfolders.length > 0) {
            const brandsToIndex = Array.from(
              new Set([brandName, ...(allowedBrandNames ?? [])].filter(Boolean))
            );
            for (const bName of brandsToIndex) {
              const found = findMatchingBrandSubfolder(contents.subfolders, bName);
              if (found) {
                rememberBrandSubfolder(rootFolderId, bName, found);
              }
            }

            // Auto-enter active brand subfolder once per root folder open
            const shouldAutoEnter =
              options?.allowAutoEnterBrand !== false &&
              autoEnteredRootRef.current !== `${rootFolderId}::${brandName}`;
            const activeBrandSubfolder = shouldAutoEnter
              ? findMatchingBrandSubfolder(contents.subfolders, brandName)
              : null;

            if (activeBrandSubfolder) {
              autoEnteredRootRef.current = `${rootFolderId}::${brandName}`;
              const subContents = await listDriveFolderContents(token, activeBrandSubfolder.id);
              setFolderContents(subContents);
              setFolderPath([
                { id: contents.folderId, name: contents.folderName },
                { id: subContents.folderId, name: subContents.folderName },
              ]);
              setAutoMatchedSubfolderName(subContents.folderName);
              return;
            }
          }
        }

        setFolderContents(contents);
        setFolderPath((prev) => {
          if (prev.length === 0) {
            return [{ id: contents.folderId, name: contents.folderName }];
          }
          const existingIdx = prev.findIndex((p) => p.id === contents.folderId);
          if (existingIdx >= 0) {
            return prev.slice(0, existingIdx + 1).map((p, i) =>
              i === existingIdx ? { id: contents.folderId, name: contents.folderName } : p
            );
          }
          return [...prev, { id: contents.folderId, name: contents.folderName }];
        });
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          clearGoogleDriveToken();
          setDriveToken(null);
          setNeedsAuth(true);
          setDriveApiEnableUrl(null);
          setError(err.message);
        } else if (err instanceof DriveApiDisabledError) {
          setDriveApiEnableUrl(err.enableUrl);
          setError(err.message);
        } else {
          setDriveApiEnableUrl(null);
          setError(
            err instanceof Error ? err.message : 'Gagal membaca isi folder Google Drive.'
          );
        }
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [driveToken, rootFolderId, brandName, allowedBrandNames]
  );

  // Auto-load Drive folder whenever authenticated and on Drive tab
  useEffect(() => {
    if (sourceTab === 'drive' && driveToken && !needsAuth) {
      void loadDriveFolder(activeDriveFolderId, driveToken, {
        allowAutoEnterBrand: folderPath.length === 0,
      });
    }
  }, [sourceTab, driveToken, needsAuth, activeDriveFolderId, folderPath.length, loadDriveFolder]);

  async function handleGoogleSignIn() {
    setIsSigningIn(true);
    setError(null);
    setDriveApiEnableUrl(null);
    setUnauthorizedDomain(null);
    try {
      const { user, accessToken } = await signInGoogleDrive();
      setDriveToken(accessToken);
      setDriveUserEmail(user.email || user.displayName || 'Akun Google');
      setNeedsAuth(false);
      onNotify(`Terhubung ke Google Drive (${user.email || 'Akun Google'}).`);
      await loadDriveFolder(activeDriveFolderId, accessToken, {
        allowAutoEnterBrand: folderPath.length === 0,
      });
    } catch (err) {
      const parsed = parseGoogleAuthError(err);
      if (parsed.silent) {
        return;
      }
      if (parsed.isUnauthorizedDomain) {
        setUnauthorizedDomain(parsed);
      } else {
        setError(parsed.message);
      }
    } finally {
      setIsSigningIn(false);
    }
  }

  async function handleCopyCurrentDomain(hostname: string) {
    try {
      await navigator.clipboard.writeText(hostname);
      setCopiedDomain(true);
      onNotify(`Domain "${hostname}" disalin ke clipboard.`);
      window.setTimeout(() => setCopiedDomain(false), 2500);
    } catch {
      onNotify(`Salin domain secara manual: ${hostname}`);
    }
  }

  async function handleGoogleSignOut() {
    await signOutGoogleDrive();
    setDriveToken(null);
    setDriveUserEmail(null);
    setFolderContents(null);
    setFolderPath([]);
    setAutoMatchedSubfolderName(null);
    autoEnteredRootRef.current = null;
    setError(null);
    setDriveApiEnableUrl(null);
    setUnauthorizedDomain(null);
    setNeedsAuth(true);
    onNotify('Koneksi Google Drive diputus dari sesi ini.');
  }

  function handleActivateSavedFolder(folderId: string, label?: string) {
    const cleanId = saveDriveFolderId(folderId);
    onSyncDriveFolderId?.(cleanId);
    setSavedFolders(loadSavedDriveFolders());
    setRootFolderId(cleanId);
    setFolderPath([]);
    setAutoMatchedSubfolderName(null);
    autoEnteredRootRef.current = null;
    setError(null);
    if (driveToken) {
      void loadDriveFolder(cleanId, driveToken, { allowAutoEnterBrand: true });
    }
    if (label) {
      onNotify(`Folder aktif berpindah ke "${label}" (ID: ${cleanId}).`);
    }
  }

  function handleAddFolderUrl() {
    const parsedId = parseDriveFolderId(newFolderUrlDraft);
    if (!parsedId) {
      setError(
        `Link atau ID folder Google Drive tidak valid. Contoh: ${DEFAULT_GOOGLE_DRIVE_FOLDER_URL}`
      );
      return;
    }
    const res = upsertSavedDriveFolder(newFolderUrlDraft, newFolderLabelDraft);
    if (!res) return;
    setError(null);
    setSavedFolders(res.list);
    setNewFolderLabelDraft('');
    setNewFolderUrlDraft('');
    handleActivateSavedFolder(res.folder.id, res.folder.label);
  }

  function handleStartEditSavedFolder(folder: SavedDriveFolder) {
    setEditingSavedId(folder.id);
    setEditSavedLabelDraft(folder.label);
    setEditSavedUrlDraft(buildDriveFolderUrl(folder.id));
    setError(null);
  }

  function handleSaveEditedFolder(oldId: string) {
    const parsedId = parseDriveFolderId(editSavedUrlDraft);
    if (!parsedId) {
      setError(
        `Link atau ID folder Google Drive tidak valid. Contoh: ${DEFAULT_GOOGLE_DRIVE_FOLDER_URL}`
      );
      return;
    }
    const res = updateSavedDriveFolder(oldId, editSavedUrlDraft, editSavedLabelDraft);
    if (!res) return;
    setError(null);
    setSavedFolders(res.list);
    setEditingSavedId(null);
    if (rootFolderId === oldId || rootFolderId === res.folder.id) {
      handleActivateSavedFolder(res.folder.id, res.folder.label);
    } else {
      onNotify(`Folder "${res.folder.label}" diperbarui (ID: ${res.folder.id}).`);
    }
  }

  function handleRemoveSavedFolder(folder: SavedDriveFolder) {
    const nextList = removeSavedDriveFolder(folder.id);
    setSavedFolders(nextList);
    if (editingSavedId === folder.id) {
      setEditingSavedId(null);
    }
    if (rootFolderId === folder.id && nextList[0]) {
      handleActivateSavedFolder(nextList[0].id, nextList[0].label);
    } else {
      onNotify(`Folder "${folder.label}" dihapus dari daftar.`);
    }
  }

  async function handleSelectDrivePhoto(
    file: DriveImageItem,
    folderNameOverride?: string
  ) {
    const token = driveToken ?? getGoogleDriveAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setDownloadingFileId(file.id);
    setError(null);
    try {
      const asset = await fetchDriveImageAsMediaAsset(token, file, {
        brandName,
        folderName: folderNameOverride || folderContents?.folderName || 'Google Drive',
      });
      onSelectPhoto(asset);
      onClose();
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearGoogleDriveToken();
        setDriveToken(null);
        setNeedsAuth(true);
      }
      setError(err instanceof Error ? err.message : 'Gagal mengambil foto dari Google Drive.');
    } finally {
      setDownloadingFileId(null);
    }
  }

  async function handleAutoFillFromDrive(
    filesToLoad: Array<DriveImageItem & { folderName?: string }>
  ) {
    if (!onFillCarouselSlides || filesToLoad.length === 0) return;
    const token = driveToken ?? getGoogleDriveAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    setAutoFillProgress({ done: 0, total: filesToLoad.length });
    setError(null);
    const loaded: MediaVaultAsset[] = [];

    try {
      for (let i = 0; i < filesToLoad.length; i += 1) {
        const asset = await fetchDriveImageAsMediaAsset(token, filesToLoad[i], {
          brandName,
          folderName: filesToLoad[i].folderName || folderContents?.folderName || 'Google Drive',
        });
        loaded.push(asset);
        setAutoFillProgress({ done: i + 1, total: filesToLoad.length });
      }
      if (loaded.length > 0) {
        onFillCarouselSlides(loaded);
        onClose();
      }
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearGoogleDriveToken();
        setDriveToken(null);
        setNeedsAuth(true);
      }
      setError(
        err instanceof Error ? err.message : 'Gagal mengisi otomatis slide dari Google Drive.'
      );
    } finally {
      setAutoFillProgress(null);
    }
  }

  async function handleRunAiPhotoPicker() {
    if (!folderContents || !contentContext) return;
    const token = driveToken ?? getGoogleDriveAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    setError(null);
    setAiRecommendPhase('scanning');
    try {
      const deepImages = await listDriveFolderImagesDeep(token, folderContents, 8);
      if (deepImages.length === 0) {
        setError(
          'Belum ada file gambar di folder maupun subfolder ini untuk dianalisis AI. Unggah foto terlebih dahulu lalu klik Segarkan.'
        );
        return;
      }

      const fileMap: Record<string, DriveIndexedImageItem> = {};
      for (const img of deepImages) {
        fileMap[img.id] = img;
      }
      setAiIndexedFilesMap(fileMap);

      setAiRecommendPhase('analyzing');
      const targetCount = carouselSlideCount ? Math.min(carouselSlideCount, 7) : 4;
      const res = await requestDrivePhotoRecommendations({
        brandName,
        contentContext,
        candidates: deepImages.map((img) => ({
          id: img.id,
          name: img.name,
          folderName: img.folderName,
          modifiedTime: img.modifiedTime,
        })),
        targetCount,
        language: 'id',
      });

      setAiRecommendation(res.data);
      if (res.data.recommendations.length > 0) {
        onNotify(
          `AI menemukan ${res.data.recommendations.length} foto terbaik dari ${deepImages.length} aset Google Drive.`
        );
      }
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearGoogleDriveToken();
        setDriveToken(null);
        setNeedsAuth(true);
      }
      setError(
        err instanceof Error ? err.message : 'Gagal menganalisis rekomendasi foto Google Drive.'
      );
    } finally {
      setAiRecommendPhase(null);
    }
  }

  const filteredDriveImages = useMemo(() => {
    const list = folderContents?.images ?? [];
    const q = driveSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((f) => f.name.toLowerCase().includes(q));
  }, [folderContents, driveSearch]);

  // Local / Cloud Media Vault filtering (strictly isolated to allowedBrandNames when assistant is brand-scoped)
  const allowedBrandNameSet = useMemo(() => {
    if (!allowedBrandNames) return null;
    return new Set(allowedBrandNames.map((n) => n.trim().toLowerCase()));
  }, [allowedBrandNames]);

  const scopedLocalAssets = useMemo(() => {
    const base = allowedBrandNameSet
      ? assets.filter((a) => allowedBrandNameSet.has(a.brandName.trim().toLowerCase()))
      : assets;
    if (brandScope === 'brand') {
      return base.filter((a) => a.brandName.toLowerCase() === brandName.toLowerCase());
    }
    return base;
  }, [assets, allowedBrandNameSet, brandScope, brandName]);

  const filteredLocalAssets = useMemo(() => {
    if (filterCategory === 'Semua') return scopedLocalAssets;
    return scopedLocalAssets.filter((a) => a.category === filterCategory);
  }, [scopedLocalAssets, filterCategory]);

  async function handleUploadLocalFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 20);
    e.target.value = '';
    if (files.length === 0) return;

    setIsUploadingLocal(true);
    setError(null);
    const created: MediaVaultAsset[] = [];
    const failedNames: string[] = [];

    try {
      for (const file of files) {
        try {
          const item = await processPhotoFileForVault(file, {
            brandName,
            category: uploadCategory,
          });
          if (cloudWorkspaceId) {
            const uploaded = await uploadQueueVisualMedia({
              dataUrl: item.dataUrl,
              aspectRatio: '4:5',
            });
            const hostedUrl = uploaded.data?.imageUrl;
            if (!hostedUrl) {
              throw new Error('Gagal mengunggah foto ke server media.');
            }
            await upsertCloudMediaVaultAsset(cloudWorkspaceId, {
              id: item.id,
              brandName: item.brandName,
              label: item.label,
              category: item.category,
              imageUrl: hostedUrl,
              thumbUrl: hostedUrl,
              width: item.width,
              height: item.height,
            });
            created.push({
              ...item,
              dataUrl: hostedUrl,
              thumbDataUrl: hostedUrl,
            });
          } else {
            created.push(item);
          }
        } catch {
          failedNames.push(file.name);
        }
      }

      if (created.length > 0) {
        if (!cloudWorkspaceId) {
          await saveMediaVaultAssets(created);
          setAssets((prev) => [...created, ...prev]);
        }
        setFilterCategory(uploadCategory);
        onNotify(
          cloudWorkspaceId
            ? `${created.length} foto disimpan ke Pustaka Cloud (${uploadCategory}) & otomatis sinkron di semua perangkat.`
            : `${created.length} foto disimpan ke Pustaka Foto Lokal (${uploadCategory}).`
        );
      }
      if (failedNames.length > 0) {
        setError(
          `Beberapa file dilewati karena format/ukuran tidak didukung: ${failedNames.join(', ')}`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan foto ke Pustaka Foto.'
      );
    } finally {
      setIsUploadingLocal(false);
    }
  }

  async function handleSyncUnsyncedLocalToCloud() {
    if (!cloudWorkspaceId || isSyncingLocalToCloud || unsyncedLocalAssets.length === 0) return;
    setIsSyncingLocalToCloud(true);
    setError(null);
    const queue = [...unsyncedLocalAssets];
    setSyncLocalProgress({ done: 0, total: queue.length });

    let uploadedCount = 0;
    const failedAssets: MediaVaultAsset[] = [];

    try {
      for (let i = 0; i < queue.length; i++) {
        const localAsset = queue[i];
        try {
          let hostedUrl = localAsset.dataUrl;
          if (hostedUrl.startsWith('data:')) {
            const uploaded = await uploadQueueVisualMedia({
              dataUrl: hostedUrl,
              aspectRatio: '4:5',
            });
            hostedUrl = uploaded.data?.imageUrl || '';
          }
          if (!hostedUrl) {
            throw new Error('URL media tidak tersedia.');
          }
          await upsertCloudMediaVaultAsset(cloudWorkspaceId, {
            id: localAsset.id,
            brandName: localAsset.brandName,
            label: localAsset.label,
            category: localAsset.category,
            imageUrl: hostedUrl,
            thumbUrl: hostedUrl,
            width: localAsset.width,
            height: localAsset.height,
          });
          uploadedCount += 1;
        } catch {
          failedAssets.push(localAsset);
        } finally {
          setSyncLocalProgress({ done: i + 1, total: queue.length });
        }
      }

      setUnsyncedLocalAssets(failedAssets);
      if (uploadedCount > 0) {
        onNotify(
          `${uploadedCount} foto lokal berhasil diunggah ke Pustaka Cloud & kini sinkron di semua perangkat.`
        );
      }
      if (failedAssets.length > 0) {
        setError(
          `${failedAssets.length} foto lokal belum berhasil diunggah ke Cloud. Periksa koneksi internet lalu coba klik Sinkronkan lagi.`
        );
      }
    } finally {
      setIsSyncingLocalToCloud(false);
      setSyncLocalProgress(null);
    }
  }

  async function handleDeleteLocal(asset: MediaVaultAsset) {
    try {
      if (cloudWorkspaceId) {
        await deleteCloudMediaVaultAsset(cloudWorkspaceId, asset.id);
        void deleteMediaVaultAsset(asset.id).catch(() => undefined);
        onNotify(`Foto "${asset.label}" dihapus dari Pustaka Cloud.`);
      } else {
        await deleteMediaVaultAsset(asset.id);
        setAssets((prev) => prev.filter((a) => a.id !== asset.id));
        onNotify(`Foto "${asset.label}" dihapus dari Pustaka Lokal.`);
      }
    } catch {
      setError(
        cloudWorkspaceId
          ? 'Gagal menghapus foto dari Pustaka Cloud.'
          : 'Gagal menghapus foto dari Pustaka Lokal.'
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1424]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Pustaka Foto Aset"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="bg-[#162A47] px-5 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#5EEAD4]">
              <FolderOpen className="w-3.5 h-3.5" />
              <span>
                {isCloudVaultEnabled
                  ? 'Pustaka Foto Aset · Google Drive & Pustaka Cloud (Sinkron Semua Perangkat)'
                  : 'Pustaka Foto Aset · Google Drive Bersama & Lokal'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
              Pilih Foto untuk {targetLabel}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 p-0.5 bg-[#0F2038] border border-[#2A456D] rounded-lg text-xs">
              <button
                type="button"
                onClick={() => {
                  setSourceTab('drive');
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  sourceTab === 'drive'
                    ? 'bg-[#E87D1E] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>Google Drive</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceTab('local');
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  sourceTab === 'local'
                    ? 'bg-[#1A7A62] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {isCloudVaultEnabled ? (
                  <Cloud className="w-3.5 h-3.5" />
                ) : (
                  <HardDrive className="w-3.5 h-3.5" />
                )}
                <span>
                  {isCloudVaultEnabled
                    ? `Pustaka Cloud (${assets.length})`
                    : `Lokal (${assets.length})`}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Pustaka Foto"
              className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#2C4B78] rounded-lg shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {unauthorizedDomain && (
          <div className="px-5 py-3.5 bg-[#FFF7ED] border-b border-[#F59E3F]/40 text-xs text-[#7C2D12] space-y-2.5 shrink-0">
            <div className="font-bold text-[#9A3412]">
              Domain aplikasi ini perlu didaftarkan sekali di Firebase Authorized Domains
            </div>
            <p className="leading-relaxed text-[#7C2D12]">
              Saat membuka Marketeam dari domain{' '}
              <span className="font-mono font-bold text-[#162A47] bg-white px-1.5 py-0.5 rounded border border-[#E6DFD5]">
                {unauthorizedDomain.hostname}
              </span>
              , Firebase mewajibkan domain tersebut masuk daftar izin terlebih dahulu agar login Google Drive &amp; Cloud Sync berjalan aman.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {unauthorizedDomain.hostname && (
                <button
                  type="button"
                  onClick={() => void handleCopyCurrentDomain(unauthorizedDomain.hostname!)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 bg-white hover:bg-[#FAF6F0] text-[#162A47] font-semibold rounded-lg border border-[#DDD4C7] transition-colors cursor-pointer"
                >
                  {copiedDomain ? (
                    <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedDomain ? 'Domain Disalin' : `Salin "${unauthorizedDomain.hostname}"`}</span>
                </button>
              )}
              {unauthorizedDomain.consoleUrl && (
                <a
                  href={unauthorizedDomain.consoleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 bg-[#162A47] hover:bg-[#1E385D] text-white font-semibold rounded-lg transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Firebase Authorized Domains</span>
                </a>
              )}
            </div>
            <p className="text-[11px] text-[#9A3412]/90">
              Langkah cepat: Klik tombol di atas → pilih tab <strong>Authorized domains</strong> → klik <strong>Add domain</strong> → tempel domain yang disalin → klik <strong>Add</strong>, lalu klik <strong>Sign in with Google</strong> lagi.
            </p>
          </div>
        )}

        {error && !unauthorizedDomain && (
          <div className="px-5 py-3 bg-[#FEF2F0] border-b border-[#DF5B42]/30 text-xs font-medium text-[#9A3412] space-y-2 shrink-0">
            <div className="leading-relaxed text-[#DF5B42]">{error}</div>
            {driveApiEnableUrl && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <a
                  href={driveApiEnableUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 bg-[#162A47] hover:bg-[#1E385D] text-white font-semibold rounded-lg transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Aktifkan Google Drive API</span>
                </a>
                <button
                  type="button"
                  disabled={isLoadingDrive}
                  onClick={() =>
                    void loadDriveFolder(activeDriveFolderId, undefined, {
                      allowAutoEnterBrand: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 h-8 px-3 bg-white hover:bg-[#FAF6F0] text-[#162A47] font-semibold border border-[#DDD4C7] rounded-lg transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} />
                  <span>Coba Segarkan</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: GOOGLE DRIVE SHARED ASSET FOLDER */}
        {sourceTab === 'drive' && (
          <>
            {needsAuth || !driveToken ? (
              <div className="flex-1 overflow-y-auto p-6 sm:p-10 flex items-center justify-center bg-[#FAF6F0]/60">
                <div className="max-w-md w-full bg-white border border-[#E6DFD5] rounded-2xl p-6 text-center space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] flex items-center justify-center text-[#162A47]">
                    <Cloud className="w-6 h-6 text-[#1A7A62]" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-[#162A47]">
                      Hubungkan Folder Aset Google Drive
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      Masuk dengan akun Google Anda (atau akun Google tim yang sudah diberi izin akses ke folder aset) untuk menelusuri foto aset brand langsung dari Google Drive.
                    </p>
                  </div>

                  <div className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl text-left text-[11px] text-[#475569] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#162A47]">
                        Folder Utama Aktif (Otomatis masuk subfolder {brandName}):
                      </span>
                      <a
                        href={buildDriveFolderUrl(rootFolderId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#D26D14] hover:underline font-semibold shrink-0"
                      >
                        <span>Buka Drive</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="font-mono text-[#1A7A62] break-all">
                      {buildDriveFolderUrl(rootFolderId)}
                    </div>
                  </div>

                  {/* Official Google Sign-In Button Styling */}
                  <div className="pt-1 flex justify-center">
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={handleGoogleSignIn}
                      className="inline-flex items-center justify-center gap-3 h-11 px-5 bg-white hover:bg-[#F8FAFC] text-[#1F1F1F] text-sm font-medium border border-[#747775] rounded-full shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {isSigningIn ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#4285F4]" />
                      ) : (
                        <svg
                          version="1.1"
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 48 48"
                          className="w-5 h-5 block shrink-0"
                          aria-hidden="true"
                        >
                          <path
                            fill="#EA4335"
                            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                          />
                          <path
                            fill="#4285F4"
                            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                          />
                          <path
                            fill="#34A853"
                            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                          />
                          <path fill="none" d="M0 0h48v48H0z" />
                        </svg>
                      )}
                      <span>{isSigningIn ? 'Menghubungkan...' : 'Sign in with Google'}</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-[#64748B]">
                    Akses hanya baca (read-only) — aplikasi tidak pernah mengubah atau menghapus file di Google Drive Anda.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Drive Top Control Bar */}
                <div className="px-5 py-3 bg-[#FAF6F0] border-b border-[#E6DFD5] space-y-2.5 shrink-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#1A7A62]">Terhubung:</span>
                      <span className="font-mono text-[#162A47]">{driveUserEmail}</span>
                      <a
                        href={`https://drive.google.com/drive/folders/${activeDriveFolderId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#D26D14] hover:underline font-medium"
                      >
                        <span>Buka di Drive</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {autoMatchedSubfolderName && (
                        <span className="text-[11px] font-medium text-[#1A7A62] bg-[#E6F4F0] px-2 py-0.5 rounded-md">
                          Subfolder Brand: {autoMatchedSubfolderName}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingFolderUrl((v) => !v)}
                        className={`inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold border rounded-lg transition-colors ${
                          editingFolderUrl
                            ? 'bg-[#162A47] text-white border-[#162A47]'
                            : 'text-[#162A47] bg-white hover:bg-[#F2EAE0] border-[#DDD4C7]'
                        }`}
                      >
                        <Settings2 className="w-3.5 h-3.5" />
                        <span>Kelola / Tambah Folder ({savedFolders.length})</span>
                      </button>
                      <button
                        type="button"
                        disabled={isLoadingDrive}
                        onClick={() =>
                          void loadDriveFolder(activeDriveFolderId, undefined, {
                            allowAutoEnterBrand: false,
                          })
                        }
                        className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`}
                        />
                        <span>Segarkan</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleGoogleSignOut}
                        title="Keluar akun Google"
                        className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#64748B] hover:text-[#DF5B42] bg-white border border-[#DDD4C7] rounded-lg"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Folder Switcher Strip when multiple folders are saved */}
                  {savedFolders.length > 1 && !editingFolderUrl && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[11px] font-semibold text-[#64748B]">Folder:</span>
                      {savedFolders.map((folder) => {
                        const isActive = folder.id === rootFolderId;
                        return (
                          <button
                            key={folder.id}
                            type="button"
                            onClick={() => handleActivateSavedFolder(folder.id, folder.label)}
                            className={`inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-semibold rounded-md border transition-colors ${
                              isActive
                                ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                                : 'bg-white text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                            }`}
                          >
                            <Folder className="w-3 h-3 shrink-0" />
                            <span className="truncate max-w-[160px]">{folder.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {editingFolderUrl && (() => {
                    const parsedNewId = parseDriveFolderId(newFolderUrlDraft);
                    const parsedEditId = parseDriveFolderId(editSavedUrlDraft);
                    return (
                      <div className="p-3 bg-white border border-[#DDD4C7] rounded-xl space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-[#162A47]">
                              Daftar Folder Google Drive (Bisa Diedit &amp; Ditambah)
                            </div>
                            <p className="text-[11px] text-[#64748B]">
                              Tempel link Google Drive apa saja — sistem otomatis mengonversinya ke ID folder sesuai struktur aplikasi.
                            </p>
                          </div>
                          {rootFolderId !== DEFAULT_GOOGLE_DRIVE_FOLDER_ID && (
                            <button
                              type="button"
                              onClick={() =>
                                handleActivateSavedFolder(
                                  DEFAULT_GOOGLE_DRIVE_FOLDER_ID,
                                  'Pustaka Utama (Semua Brand)'
                                )
                              }
                              className="h-7 px-2.5 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md whitespace-nowrap"
                            >
                              Kembali ke Folder Utama
                            </button>
                          )}
                        </div>

                        {/* Saved Folders List */}
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                          {savedFolders.map((folder) => {
                            const isActive = folder.id === rootFolderId;
                            const isEditing = editingSavedId === folder.id;

                            if (isEditing) {
                              return (
                                <div
                                  key={folder.id}
                                  className="p-2.5 bg-[#FAF6F0] border border-[#E87D1E]/50 rounded-lg space-y-2"
                                >
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <input
                                      type="text"
                                      value={editSavedLabelDraft}
                                      onChange={(e) => setEditSavedLabelDraft(e.target.value)}
                                      placeholder="Nama / Label Folder"
                                      className="h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={editSavedUrlDraft}
                                      onChange={(e) => setEditSavedUrlDraft(e.target.value)}
                                      placeholder="Tempel link folder Google Drive atau ID..."
                                      className="sm:col-span-2 h-8 px-2.5 text-xs font-mono text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                                    />
                                  </div>
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="text-[11px]">
                                      {parsedEditId ? (
                                        <span className="font-mono text-[#1A7A62] font-semibold">
                                          ✓ ID Folder otomatis: {parsedEditId}
                                        </span>
                                      ) : (
                                        <span className="text-[#DF5B42] font-medium">
                                          Link / ID folder belum valid
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        disabled={!parsedEditId}
                                        onClick={() => handleSaveEditedFolder(folder.id)}
                                        className="h-7 px-3 text-[11px] font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md disabled:opacity-50"
                                      >
                                        Simpan Perubahan
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingSavedId(null)}
                                        className="h-7 px-2.5 text-[11px] font-semibold text-[#64748B] bg-white border border-[#DDD4C7] rounded-md"
                                      >
                                        Batal
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <div
                                key={folder.id}
                                className={`flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-lg border ${
                                  isActive
                                    ? 'bg-[#EEF7F4] border-[#1A7A62]/45'
                                    : 'bg-[#FAF6F0]/60 border-[#E6DFD5]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleActivateSavedFolder(folder.id, folder.label)}
                                  className="flex items-center gap-2 min-w-0 text-left flex-1"
                                >
                                  <Folder
                                    className={`w-4 h-4 shrink-0 ${
                                      isActive ? 'text-[#1A7A62]' : 'text-[#E87D1E]'
                                    }`}
                                  />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-semibold text-[#162A47] truncate">
                                        {folder.label}
                                      </span>
                                      {isActive && (
                                        <span className="text-[10px] font-bold text-[#1A7A62] bg-white border border-[#1A7A62]/30 px-1.5 py-0.2 rounded">
                                          Aktif
                                        </span>
                                      )}
                                    </div>
                                    <div className="font-mono text-[10px] text-[#64748B] truncate">
                                      ID: {folder.id}
                                    </div>
                                  </div>
                                </button>

                                <div className="flex items-center gap-1 shrink-0">
                                  <a
                                    href={buildDriveFolderUrl(folder.id)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Buka folder di Google Drive"
                                    className="p-1.5 text-[#64748B] hover:text-[#D26D14] bg-white border border-[#DDD4C7] rounded-md"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditSavedFolder(folder)}
                                    title="Edit nama atau ganti link folder"
                                    className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  {savedFolders.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveSavedFolder(folder)}
                                      title="Hapus dari daftar folder"
                                      aria-label="Hapus dari daftar folder"
                                      className="p-1.5 text-[#64748B] hover:text-[#DF5B42] bg-white border border-[#DDD4C7] rounded-md"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Add New Drive Folder Form */}
                        <div className="pt-2.5 border-t border-[#E6DFD5] space-y-2">
                          <div className="text-[11px] font-bold text-[#162A47]">
                            + Tambah Link Folder Google Drive Baru
                          </div>
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <input
                              type="text"
                              value={newFolderLabelDraft}
                              onChange={(e) => setNewFolderLabelDraft(e.target.value)}
                              placeholder="Nama folder (opsional, mis. Aset Klien)"
                              className="sm:w-48 h-8 px-2.5 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={newFolderUrlDraft}
                              onChange={(e) => setNewFolderUrlDraft(e.target.value)}
                              placeholder="Tempel link folder Google Drive atau ID..."
                              className="flex-1 h-8 px-2.5 text-xs font-mono text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={!parsedNewId}
                              onClick={handleAddFolderUrl}
                              className="inline-flex items-center justify-center gap-1 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap disabled:opacity-50"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Tambah &amp; Buka</span>
                            </button>
                          </div>
                          {newFolderUrlDraft.trim() && (
                            <div className="text-[11px]">
                              {parsedNewId ? (
                                <span className="font-mono text-[#1A7A62] font-semibold">
                                  ✓ Otomatis dikonversi ke ID Folder: {parsedNewId}
                                </span>
                              ) : (
                                <span className="text-[#DF5B42] font-medium">
                                  Format link belum dikenali — tempel URL folder Google Drive (contoh: https://drive.google.com/drive/folders/...)
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Breadcrumb + Search + Auto-Fill Carousel Bar */}
                <div className="px-5 py-2.5 bg-white border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                  <div className="flex flex-wrap items-center gap-1 text-xs min-w-0">
                    {folderPath.map((crumb, idx) => {
                      const isLast = idx === folderPath.length - 1;
                      return (
                        <div key={crumb.id} className="inline-flex items-center gap-1 min-w-0">
                          {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8]" />}
                          <button
                            type="button"
                            disabled={isLast}
                            onClick={() => {
                              setFolderPath((prev) => prev.slice(0, idx + 1));
                            }}
                            className={`truncate max-w-[180px] ${
                              isLast
                                ? 'font-bold text-[#162A47]'
                                : 'font-medium text-[#1A7A62] hover:underline'
                            }`}
                          >
                            {crumb.name}
                          </button>
                        </div>
                      );
                    })}
                    {folderContents && (
                      <span className="text-[#64748B] font-mono tabular-nums ml-1.5">
                        ({folderContents.images.length} foto
                        {folderContents.subfolders.length > 0
                          ? ` · ${folderContents.subfolders.length} subfolder`
                          : ''}
                        )
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={driveSearch}
                        onChange={(e) => setDriveSearch(e.target.value)}
                        placeholder="Cari nama foto..."
                        className="h-8 pl-8 pr-2.5 w-44 text-xs text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                      />
                    </div>

                    {contentContext && folderContents && (
                      <button
                        type="button"
                        disabled={
                          Boolean(aiRecommendPhase) ||
                          isLoadingDrive ||
                          Boolean(autoFillProgress) ||
                          Boolean(downloadingFileId)
                        }
                        onClick={handleRunAiPhotoPicker}
                        className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-60 whitespace-nowrap transition-colors"
                      >
                        {aiRecommendPhase ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>
                              {aiRecommendPhase === 'scanning'
                                ? 'Memindai Drive...'
                                : 'AI Memilih Foto...'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>AI Pilih Foto Cocok</span>
                          </>
                        )}
                      </button>
                    )}

                    {onFillCarouselSlides &&
                      carouselSlideCount &&
                      filteredDriveImages.length > 0 && (
                        <button
                          type="button"
                          disabled={Boolean(autoFillProgress) || Boolean(downloadingFileId)}
                          onClick={() =>
                            handleAutoFillFromDrive(
                              filteredDriveImages.slice(0, carouselSlideCount)
                            )
                          }
                          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg disabled:opacity-60 whitespace-nowrap"
                        >
                          {autoFillProgress ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5EEAD4]" />
                              <span>
                                Memuat {autoFillProgress.done}/{autoFillProgress.total}...
                              </span>
                            </>
                          ) : (
                            <>
                              <Layers className="w-3.5 h-3.5 text-[#5EEAD4]" />
                              <span>
                                Isi Otomatis Slide 1–
                                {Math.min(carouselSlideCount, filteredDriveImages.length)}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                  </div>
                </div>

                {/* Drive Contents: AI Recommendations + Subfolders + Photo Grid */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {isLoadingDrive ? (
                    <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#64748B]">
                      <Loader2 className="w-4 h-4 animate-spin text-[#E87D1E]" />
                      <span>Membaca folder Google Drive...</span>
                    </div>
                  ) : (
                    <>
                      {/* AI Smart Photo Picker Recommendation Shelf */}
                      {aiRecommendation && aiRecommendation.recommendations.length > 0 && (
                        <div className="p-4 bg-[#FFF7ED] border border-[#E87D1E]/40 rounded-xl space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5 min-w-0">
                              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A3412]">
                                <Sparkles className="w-3.5 h-3.5 text-[#E87D1E]" />
                                <span>
                                  Rekomendasi AI untuk &ldquo;{contentContext?.title || targetLabel}&rdquo;
                                </span>
                              </div>
                              <p className="text-xs text-[#7C2D12] leading-relaxed">
                                {aiRecommendation.strategyTip}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              {onFillCarouselSlides && carouselSlideCount && (
                                <button
                                  type="button"
                                  disabled={Boolean(autoFillProgress) || Boolean(downloadingFileId)}
                                  onClick={() => {
                                    const orderedFiles = aiRecommendation.recommendations
                                      .map((rec) => aiIndexedFilesMap[rec.fileId])
                                      .filter((f): f is DriveIndexedImageItem => Boolean(f))
                                      .slice(0, carouselSlideCount);
                                    if (orderedFiles.length > 0) {
                                      void handleAutoFillFromDrive(orderedFiles);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-60 whitespace-nowrap"
                                >
                                  <Layers className="w-3.5 h-3.5" />
                                  <span>
                                    Pasang Semua ke Slide 1–
                                    {Math.min(
                                      carouselSlideCount,
                                      aiRecommendation.recommendations.length
                                    )}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setAiRecommendation(null)}
                                className="h-8 px-2.5 text-xs font-semibold text-[#7C2D12] bg-white hover:bg-[#FAF6F0] border border-[#E87D1E]/30 rounded-lg"
                              >
                                Tutup
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            {aiRecommendation.recommendations.map((rec) => {
                              const file = aiIndexedFilesMap[rec.fileId];
                              if (!file) return null;
                              const isBusy = downloadingFileId === file.id;
                              return (
                                <div
                                  key={rec.fileId}
                                  className="bg-white border border-[#E87D1E]/35 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs"
                                >
                                  <div>
                                    <div className="w-full aspect-[4/3] bg-[#E6DFD5] overflow-hidden relative">
                                      <DriveThumbImg file={file} accessToken={driveToken} />
                                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#162A47]/90 text-[10px] font-mono font-bold text-[#5EEAD4]">
                                        #{rec.rank} · {rec.matchScore}%
                                      </span>
                                      {isBusy && (
                                        <div className="absolute inset-0 bg-[#162A47]/70 flex flex-col items-center justify-center gap-1 text-white">
                                          <Loader2 className="w-5 h-5 animate-spin text-[#5EEAD4]" />
                                          <span className="text-[11px] font-semibold">Memasang...</span>
                                        </div>
                                      )}
                                    </div>
                                    <div className="p-2.5 space-y-1">
                                      <div className="text-[10px] font-mono font-bold text-[#D26D14] uppercase truncate">
                                        {rec.suggestedUse}
                                      </div>
                                      <div className="text-xs font-bold text-[#162A47] truncate">
                                        {file.name.replace(/\.[^.]+$/, '')}
                                      </div>
                                      <div className="text-[10px] font-semibold text-[#1A7A62] truncate">
                                        Folder: {file.folderName}
                                      </div>
                                      <p className="text-[11px] text-[#475569] leading-snug line-clamp-2">
                                        {rec.reason}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="px-2.5 pb-2.5">
                                    <button
                                      type="button"
                                      disabled={Boolean(downloadingFileId) || Boolean(autoFillProgress)}
                                      onClick={() => handleSelectDrivePhoto(file, file.folderName)}
                                      className="w-full h-8 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg disabled:opacity-60 transition-colors"
                                    >
                                      Pasang Foto Ini
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Subfolder strip */}
                      {folderContents && folderContents.subfolders.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-[11px] font-bold text-[#64748B]">
                            Subfolder Kategori di Drive
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {folderContents.subfolders.map((sf) => (
                              <button
                                key={sf.id}
                                type="button"
                                onClick={() => {
                                  setDriveSearch('');
                                  setFolderPath((prev) => [...prev, sf]);
                                }}
                                className="inline-flex items-center gap-2 px-3 py-2 bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#E6DFD5] hover:border-[#E87D1E] rounded-xl text-xs font-semibold text-[#162A47] transition-colors"
                              >
                                <Folder className="w-4 h-4 text-[#E87D1E]" />
                                <span>{sf.name}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Photo Grid */}
                      {error && !folderContents ? (
                        <div className="py-14 text-center space-y-3 max-w-md mx-auto">
                          <Cloud className="w-8 h-8 text-[#DF5B42] mx-auto" />
                          <h3 className="text-sm font-bold text-[#162A47]">
                            Belum Dapat Memuat Isi Folder Google Drive
                          </h3>
                          <p className="text-xs text-[#64748B] leading-relaxed">
                            Periksa pemberitahuan di bagian atas, lalu klik tombol di bawah untuk mencoba memuat ulang folder pustaka.
                          </p>
                          <div className="pt-1 flex justify-center gap-2">
                            <button
                              type="button"
                              disabled={isLoadingDrive}
                              onClick={() =>
                                void loadDriveFolder(activeDriveFolderId, undefined, {
                                  allowAutoEnterBrand: true,
                                })
                              }
                              className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#162A47] hover:bg-[#1E385D] text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`}
                              />
                              <span>Muat Ulang Folder</span>
                            </button>
                          </div>
                        </div>
                      ) : filteredDriveImages.length === 0 ? (
                        <div className="py-14 text-center space-y-2 max-w-md mx-auto">
                          <Camera className="w-8 h-8 text-[#94A3B8] mx-auto" />
                          <h3 className="text-sm font-bold text-[#162A47]">
                            {driveSearch.trim()
                              ? `Tidak ada foto yang cocok dengan "${driveSearch}"`
                              : 'Belum Ada Foto di Folder Ini'}
                          </h3>
                          <p className="text-xs text-[#64748B] leading-relaxed">
                            {folderContents?.subfolders.length
                              ? 'Buka salah satu subfolder di atas, atau unggah foto JPG/PNG ke folder Google Drive Anda lalu klik Segarkan.'
                              : 'Unggah foto aset brand ke folder Google Drive Anda lalu klik tombol Segarkan di atas.'}
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                          {filteredDriveImages.map((file) => {
                            const isBusy = downloadingFileId === file.id;
                            return (
                              <button
                                key={file.id}
                                type="button"
                                disabled={Boolean(downloadingFileId) || Boolean(autoFillProgress)}
                                onClick={() => handleSelectDrivePhoto(file)}
                                className="group relative text-left bg-[#FAF6F0] border border-[#E6DFD5] hover:border-[#E87D1E] rounded-xl overflow-hidden flex flex-col transition-all disabled:opacity-60"
                              >
                                <div className="w-full aspect-[4/3] bg-[#E6DFD5] overflow-hidden relative">
                                  <DriveThumbImg file={file} accessToken={driveToken} />
                                  {isBusy && (
                                    <div className="absolute inset-0 bg-[#162A47]/70 flex flex-col items-center justify-center gap-1 text-white">
                                      <Loader2 className="w-5 h-5 animate-spin text-[#5EEAD4]" />
                                      <span className="text-[11px] font-semibold">Memasang...</span>
                                    </div>
                                  )}
                                </div>
                                <div className="p-2.5 space-y-0.5">
                                  <div className="text-[11px] font-semibold text-[#1A7A62] truncate">
                                    {folderContents?.folderName || 'Google Drive'}
                                  </div>
                                  <div className="text-xs font-semibold text-[#162A47] truncate">
                                    {file.name.replace(/\.[^.]+$/, '')}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </>
        )}

        {/* TAB 2: LOCAL INDEXEDDB VAULT (100% PRESERVED) */}
        {sourceTab === 'local' && (
          <>
            {/* Upload Bar */}
            <div className="px-5 py-3.5 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#162A47]">Simpan ke Kategori:</span>
                <select
                  aria-label="Kategori upload foto"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as MediaVaultCategory)}
                  className="h-9 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg"
                >
                  {MEDIA_VAULT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <label className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg cursor-pointer whitespace-nowrap">
                  {isUploadingLocal ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{isCloudVaultEnabled ? 'Mengunggah ke Cloud...' : 'Menyimpan Foto...'}</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {isCloudVaultEnabled
                          ? '+ Tambah Foto Cloud (Bisa Banyak)'
                          : '+ Tambah Foto Lokal (Bisa Banyak)'}
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    multiple
                    disabled={isUploadingLocal}
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleUploadLocalFiles}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex items-center gap-1 p-0.5 bg-white border border-[#DDD4C7] rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setBrandScope('all')}
                  className={`px-2.5 py-1 rounded-md font-semibold ${
                    brandScope === 'all' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                  }`}
                >
                  Semua ({assets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBrandScope('brand')}
                  className={`px-2.5 py-1 rounded-md font-semibold ${
                    brandScope === 'brand' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
                  }`}
                >
                  {brandName}
                </button>
              </div>
            </div>

            {/* Category Filter + Auto-Fill Carousel Bar */}
            <div className="px-5 py-2.5 bg-white border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['Semua', ...MEDIA_VAULT_CATEGORIES] as const).map((cat) => {
                  const count =
                    cat === 'Semua'
                      ? scopedLocalAssets.length
                      : scopedLocalAssets.filter((a) => a.category === cat).length;
                  const active = filterCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilterCategory(cat)}
                      className={`h-7 px-2.5 text-xs font-semibold rounded-md border transition-colors ${
                        active
                          ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                          : 'bg-[#FAF6F0] text-[#475569] border-[#E6DFD5] hover:text-[#162A47]'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>

              {onFillCarouselSlides && carouselSlideCount && filteredLocalAssets.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onFillCarouselSlides(filteredLocalAssets.slice(0, carouselSlideCount));
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  <span>
                    Isi Otomatis Slide 1–{Math.min(carouselSlideCount, filteredLocalAssets.length)}{' '}
                    dari Filter Ini
                  </span>
                </button>
              )}
            </div>

            {/* Cross-Device Cloud vs Device-Local Sync Status Strip */}
            {isCloudVaultEnabled ? (
              unsyncedLocalAssets.length > 0 ? (
                <div className="px-5 py-2.5 bg-[#FFF7ED] border-b border-[#FED7AA] flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A3412] shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <HardDrive className="w-3.5 h-3.5 text-[#D26D14] shrink-0" />
                    <span className="leading-snug">
                      <strong className="font-semibold tabular-nums">
                        {unsyncedLocalAssets.length} foto lokal
                      </strong>{' '}
                      di perangkat ini belum tersinkron ke Cloud.
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isSyncingLocalToCloud}
                    onClick={() => void handleSyncUnsyncedLocalToCloud()}
                    className="inline-flex items-center gap-1.5 h-7 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {isSyncingLocalToCloud ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span className="tabular-nums">
                          Menyinkronkan {syncLocalProgress?.done ?? 0}/{syncLocalProgress?.total ?? unsyncedLocalAssets.length}...
                        </span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3 h-3" />
                        <span>Sinkronkan ke Cloud Sekarang</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="px-5 py-2 bg-[#EEF7F4] border-b border-[#CBE5DC] flex items-center gap-2 text-[11px] text-[#14634F] shrink-0">
                  <Cloud className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                  <span>
                    Sinkronisasi Cloud Aktif · Semua foto di tab ini otomatis tersedia di laptop, HP, dan anggota tim.
                  </span>
                </div>
              )
            ) : (
              <div className="px-5 py-2.5 bg-[#FFFBEB] border-b border-[#FDE68A] flex items-start sm:items-center gap-2 text-[11px] text-[#92400E] shrink-0">
                <HardDrive className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  <strong className="font-semibold">Penyimpanan Lokal Perangkat:</strong> Foto yang diunggah di sini hanya tersimpan di browser perangkat ini. Masuk akun Google di atas atau gunakan tab <strong>Google Drive</strong> agar foto ikut sinkron antar-perangkat.
                </span>
              </div>
            )}

            {/* Local / Cloud Photo Grid */}
            <div className="flex-1 overflow-y-auto p-5">
              {isLoadingLocal ? (
                <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#64748B]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {isCloudVaultEnabled ? 'Memuat Pustaka Cloud...' : 'Memuat Pustaka Lokal...'}
                  </span>
                </div>
              ) : filteredLocalAssets.length === 0 ? (
                <div className="py-14 text-center space-y-2 max-w-md mx-auto">
                  <Camera className="w-8 h-8 text-[#94A3B8] mx-auto" />
                  <h3 className="text-sm font-bold text-[#162A47]">
                    {assets.length === 0
                      ? isCloudVaultEnabled
                        ? 'Pustaka Foto Cloud Masih Kosong'
                        : 'Pustaka Foto Lokal Masih Kosong'
                      : `Belum Ada Foto di Kategori "${filterCategory}"`}
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    {isCloudVaultEnabled
                      ? 'Unggah foto di sini agar otomatis tersimpan di Cloud dan langsung tersedia di laptop, HP, tablet, maupun akun asisten tim Anda.'
                      : 'Anda bisa memakai tab Google Drive di atas untuk aset bersama asisten, atau masuk dengan akun Google agar foto di sini tersinkron ke semua perangkat.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                  {filteredLocalAssets.map((asset) => {
                    const isHostedCloudAsset =
                      Boolean(asset.dataUrl) && !asset.dataUrl.startsWith('data:');
                    return (
                      <div
                        key={asset.id}
                        className="group relative bg-[#FAF6F0] border border-[#E6DFD5] hover:border-[#E87D1E] rounded-xl overflow-hidden flex flex-col transition-all"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPhoto(asset);
                            onClose();
                          }}
                          className="text-left flex-1 flex flex-col"
                        >
                          <div className="w-full aspect-[4/3] bg-[#E6DFD5] overflow-hidden">
                            <img
                              src={asset.thumbDataUrl || asset.dataUrl}
                              alt={asset.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          </div>
                          <div className="p-2.5 space-y-0.5">
                            <div className="text-[11px] font-medium text-[#475569] truncate">
                              <span className="font-semibold text-[#1A7A62]">{asset.category}</span>
                              <span aria-hidden="true" className="mx-1 text-[#CBD5E1]">·</span>
                              <span
                                className={
                                  isHostedCloudAsset ? 'text-[#14634F]' : 'text-[#B45309]'
                                }
                              >
                                {isHostedCloudAsset ? 'Cloud' : 'Lokal Perangkat'}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-[#162A47] truncate">
                              {asset.label}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteLocal(asset)}
                          title={
                            isCloudVaultEnabled
                              ? 'Hapus dari Pustaka Cloud'
                              : 'Hapus dari Pustaka Lokal'
                          }
                          aria-label={`Hapus ${asset.label}`}
                          className="absolute top-2 right-2 w-7 h-7 inline-flex items-center justify-center rounded-md bg-[#0B1424]/75 hover:bg-[#DF5B42] text-white transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
