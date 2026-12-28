import {
  Camera,
  Check,
  Copy,
  ExternalLink,
  Folder,
  FolderOpen,
  Loader2,
  Pencil,
  Plus,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { requestPhotoPrompts } from '../lib/apiClient';
import {
  buildDriveFolderUrl,
  loadSavedDriveFolderId,
  loadSavedDriveFolders,
  parseDriveFolderId,
  removeSavedDriveFolder,
  resolvePreferredBrandDriveTarget,
  saveDriveFolderId,
  updateSavedDriveFolder,
  upsertSavedDriveFolder,
  type SavedDriveFolder,
} from '../lib/googleDriveAssets';
import { CharacterAssetSelectorBar } from './CharacterAssetSelectorBar';
import {
  getBrandVisualIdentity,
  type BrandBrain,
  type ImageAspectRatio,
  type PhotoPromptDirectorOutput,
  type PhotoPromptMode,
} from '../shared/marketingTypes';

interface PhotoPromptDirectorModalProps {
  activeBrand: BrandBrain;
  targetLabel: string;
  headline: string;
  subcopy?: string;
  itemBody?: string;
  contentTitle?: string;
  channel: string;
  aspectRatio: ImageAspectRatio;
  layoutContext: 'poster-full' | 'reels-safe-zone' | 'carousel-split-top' | 'carousel-full-bg';
  slideRole?: 'cover' | 'content' | 'cta' | 'single';
  slideIndex?: number;
  slideTotal?: number;
  onSyncDriveFolderId?: (folderId: string) => void;
  onUploadGeneratedPhoto: (
    file: File,
    recommendedFocusY?: number,
    saveToVault?: boolean
  ) => void | Promise<void>;
  onNotify: (message: string) => void;
  onClose: () => void;
}

const PHOTO_MODES: Array<{
  id: PhotoPromptMode;
  label: string;
  desc: string;
}> = [
  {
    id: 'poster-background',
    label: 'Latar Poster (Tanpa Teks)',
    desc: 'Ruang kosong rapi untuk headline & tombol CTA poster.',
  },
  {
    id: 'product-staging',
    label: 'Product Staging (Edit Foto Produk)',
    desc: 'Tempel + unggah foto produk asli di Gemini untuk ganti latar studio.',
  },
  {
    id: 'editorial-lifestyle',
    label: 'Editorial / Lifestyle Realistis',
    desc: 'Gaya foto candid natural fotografer, hangat & human-first.',
  },
  {
    id: 'flatlay-minimal',
    label: 'Flatlay / Minimalis',
    desc: 'Komposisi overhead / meja bersih selaras warna Brand Brain.',
  },
  {
    id: 'documentary-nusantara',
    label: 'Dokumenter & Travel Nusantara (Fujifilm Editorial)',
    desc: 'Fotografi lapangan alam, budaya & manusia Indonesia bergaya film hangat tanpa kesan studio/brosur.',
  },
];

function isDocumentaryNusantaraBrand(brand: BrandBrain): boolean {
  const haystack = `${brand.brandName} ${brand.industryNiche}`.toLowerCase();
  return /bukti indonesia|nusantara|pariwisata|wisata|travel|budaya|sejarah|heritage/.test(haystack);
}

function focusToPercent(focus: 'top' | 'center' | 'bottom'): number {
  if (focus === 'top') return 18;
  if (focus === 'bottom') return 78;
  return 45;
}

export function PhotoPromptDirectorModal({
  activeBrand,
  targetLabel,
  headline,
  subcopy,
  itemBody,
  contentTitle,
  channel,
  aspectRatio,
  layoutContext,
  slideRole,
  slideIndex,
  slideTotal,
  onSyncDriveFolderId,
  onUploadGeneratedPhoto,
  onNotify,
  onClose,
}: PhotoPromptDirectorModalProps) {
  const visual = getBrandVisualIdentity(activeBrand);
  const [mode, setMode] = useState<PhotoPromptMode>(() =>
    isDocumentaryNusantaraBrand(activeBrand) ? 'documentary-nusantara' : 'poster-background'
  );
  const [customDirection, setCustomDirection] = useState('');
  const [selectedCharacterId, setSelectedCharacterId] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PhotoPromptDirectorOutput | null>(null);
  const [promptLangByIdx, setPromptLangByIdx] = useState<Record<number, 'en' | 'id'>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lastCopiedFocus, setLastCopiedFocus] = useState<number | undefined>(undefined);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [saveToVault, setSaveToVault] = useState(true);

  // Connected Google Drive Library Folder state (editable + multi-folder with auto URL-to-ID)
  const [activeRootFolderId, setActiveRootFolderId] = useState<string>(() =>
    loadSavedDriveFolderId()
  );
  const [savedFolders, setSavedFolders] = useState<SavedDriveFolder[]>(() =>
    loadSavedDriveFolders()
  );
  const [driveTarget, setDriveTarget] = useState(() =>
    resolvePreferredBrandDriveTarget(activeBrand.brandName)
  );
  const [showFolderManager, setShowFolderManager] = useState(false);
  const [newFolderLabel, setNewFolderLabel] = useState('');
  const [newFolderInput, setNewFolderInput] = useState('');
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editLabelDraft, setEditLabelDraft] = useState('');
  const [editUrlDraft, setEditUrlDraft] = useState('');

  function refreshDriveState(nextRootId?: string) {
    const resolvedRoot = nextRootId ? saveDriveFolderId(nextRootId) : loadSavedDriveFolderId();
    if (nextRootId) {
      onSyncDriveFolderId?.(resolvedRoot);
    }
    setActiveRootFolderId(resolvedRoot);
    setSavedFolders(loadSavedDriveFolders());
    setDriveTarget(resolvePreferredBrandDriveTarget(activeBrand.brandName));
  }

  function handleAddDriveFolder() {
    const parsedId = parseDriveFolderId(newFolderInput);
    if (!parsedId) {
      setError('Link atau ID folder Google Drive tidak valid.');
      return;
    }
    const res = upsertSavedDriveFolder(newFolderInput, newFolderLabel);
    if (!res) return;
    setError(null);
    setNewFolderLabel('');
    setNewFolderInput('');
    refreshDriveState(res.folder.id);
    onNotify(`Folder "${res.folder.label}" ditambahkan & otomatis dikonversi (ID: ${res.folder.id}).`);
  }

  function handleSaveEditedDriveFolder(oldId: string) {
    const parsedId = parseDriveFolderId(editUrlDraft);
    if (!parsedId) {
      setError('Link atau ID folder Google Drive tidak valid.');
      return;
    }
    const res = updateSavedDriveFolder(oldId, editUrlDraft, editLabelDraft);
    if (!res) return;
    setError(null);
    setEditingFolderId(null);
    refreshDriveState(activeRootFolderId === oldId ? res.folder.id : undefined);
    onNotify(`Folder "${res.folder.label}" diperbarui (ID: ${res.folder.id}).`);
  }

  function handleDeleteDriveFolder(folder: SavedDriveFolder) {
    const nextList = removeSavedDriveFolder(folder.id);
    setSavedFolders(nextList);
    if (editingFolderId === folder.id) setEditingFolderId(null);
    refreshDriveState(activeRootFolderId === folder.id ? nextList[0]?.id : undefined);
    onNotify(`Folder "${folder.label}" dihapus dari daftar.`);
  }

  const selectedCharacter =
    (activeBrand.characterAssets ?? []).find((c) => c.id === selectedCharacterId) ?? undefined;

  async function handleGeneratePrompts() {
    if (isGenerating) return;
    setIsGenerating(true);
    setError(null);
    try {
      const res = await requestPhotoPrompts({
        brand: activeBrand,
        headline: headline.trim() || activeBrand.brandName,
        subcopy: subcopy?.trim() || undefined,
        itemBody: itemBody?.trim() || undefined,
        contentTitle: contentTitle?.trim() || undefined,
        channel,
        aspectRatio,
        mode,
        layoutContext,
        slideRole,
        slideIndex,
        slideTotal,
        customDirection: customDirection.trim() || undefined,
        characterAsset: selectedCharacter,
        language: activeBrand.defaultLanguage,
      });
      setResult(res.data);
      setPromptLangByIdx({});
      onNotify(
        selectedCharacter
          ? `3 konsep prompt foto AI (Karakter terkunci: ${selectedCharacter.name}) siap disalin.`
          : `3 konsep prompt foto AI siap disalin untuk ${targetLabel}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal meracik prompt foto AI.');
    } finally {
      setIsGenerating(false);
    }
  }

  function handleCopyPrompt(
    idx: number,
    lang: 'en' | 'id',
    text: string,
    recommendedFocus: 'top' | 'center' | 'bottom'
  ) {
    navigator.clipboard?.writeText(text);
    const key = `${idx}-${lang}`;
    setCopiedKey(key);
    setLastCopiedFocus(focusToPercent(recommendedFocus));
    setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
    onNotify(
      `Prompt (${lang.toUpperCase()}) disalin! Tempel langsung di Aplikasi Gemini atau Google Flow Anda.`
    );
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingPhoto(true);
    setError(null);
    try {
      await onUploadGeneratedPhoto(file, lastCopiedFocus, saveToVault);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memasang foto hasil generate.');
    } finally {
      setIsUploadingPhoto(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-prompt-director-title"
    >
      <div className="w-full max-w-4xl max-h-[92vh] bg-white border border-[#E6DFD5] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#162A47] px-5 py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono text-[#5EEAD4]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>AI PHOTO PROMPT DIRECTOR · GOOGLE AI PRO READY (RP 0 BIAYA API)</span>
            </div>
            <h3
              id="photo-prompt-director-title"
              className="text-base sm:text-lg font-bold text-white leading-snug"
            >
              Racik Prompt Foto Poster — {targetLabel}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Otomatis membaca warna Brand Brain (
              <span className="font-mono text-[#FBBF77]">{visual.primaryColor}</span>,{' '}
              <span className="font-mono text-[#FBBF77]">{visual.accentColor}</span>), rasio{' '}
              <strong className="text-white">{aspectRatio}</strong>, dan naskah konten agar foto dari Aplikasi Gemini / Google Flow langsung klop dengan tata letak poster Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela Prompt Foto AI"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 bg-[#FAF6F0]/45">
          {/* 3-Step Workflow Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 bg-white border border-[#E6DFD5] rounded-xl">
              <div className="font-mono text-[11px] font-bold text-[#1A7A62]">01 · RACIK</div>
              <div className="text-[#162A47] font-semibold mt-0.5">
                Pilih gaya foto &amp; klik Racik Prompt
              </div>
            </div>
            <div className="p-3 bg-white border border-[#E6DFD5] rounded-xl">
              <div className="font-mono text-[11px] font-bold text-[#E87D1E]">02 · GENERATE</div>
              <div className="text-[#162A47] font-semibold mt-0.5">
                Salin prompt → tempel di Gemini / Flow
              </div>
            </div>
            <div className="p-3 bg-white border border-[#E6DFD5] rounded-xl">
              <div className="font-mono text-[11px] font-bold text-[#162A47]">03 · PASANG</div>
              <div className="text-[#162A47] font-semibold mt-0.5">
                Unggah hasilnya di tombol bawah langsung ke poster
              </div>
            </div>
          </div>

          {/* Controls Card */}
          <div className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-4">
            <div className="text-xs text-[#475569] bg-[#FAF6F0] px-3 py-2.5 rounded-lg border border-[#E6DFD5] space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-[#162A47]">
                    Brief Visual{' '}
                    {slideRole === 'cover'
                      ? 'Cover'
                      : slideRole === 'cta'
                        ? 'Penutup / CTA'
                        : slideRole === 'content'
                          ? `Slide Poin 0${(slideIndex ?? 0) + 1}`
                          : 'Poster'}
                    :
                  </strong>{' '}
                  <span className="font-medium text-[#162A47]">“{headline || activeBrand.brandName}”</span>
                  <span className="mx-1.5 text-[#94A3B8]">·</span>
                  <span className="font-mono text-[#1A7A62]">{aspectRatio}</span>
                </div>
                <span className="text-[11px] font-medium text-[#1A7A62]">
                  {mode === 'documentary-nusantara'
                    ? '3 konsep: Lanskap Alam · Penjaga Budaya · Detail Dokumenter'
                    : '3 konsep: Metafora · Aksi+Properti · Close-Up'}
                </span>
              </div>
              {subcopy?.trim() && (
                <p className="text-[11px] text-[#64748B] line-clamp-2 leading-relaxed">
                  Isi slide: {subcopy.trim()}
                </p>
              )}
            </div>

            <div>
              <div className="text-xs font-bold text-[#162A47] mb-2">Pilih Gaya &amp; Kebutuhan Foto</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PHOTO_MODES.map((opt) => {
                  const active = mode === opt.id;
                  const isFullSpan = opt.id === 'documentary-nusantara';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => setMode(opt.id)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        isFullSpan ? 'sm:col-span-2' : ''
                      } ${
                        active
                          ? 'bg-[#162A47] text-white border-[#162A47]'
                          : 'bg-[#FAF6F0]/60 text-[#162A47] border-[#DDD4C7] hover:bg-[#FAF6F0]'
                      }`}
                    >
                      <div className="text-xs font-bold leading-snug">{opt.label}</div>
                      <div
                        className={`text-[11px] mt-0.5 leading-relaxed ${
                          active ? 'text-slate-300' : 'text-[#64748B]'
                        }`}
                      >
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
              {mode === 'documentary-nusantara' && (
                <p className="mt-2 px-3 py-2 text-[11px] text-[#1F4E3D] bg-[#F4EFE6] border border-[#D8CEBE] rounded-lg leading-relaxed">
                  <strong>Catatan Keaslian Bukti:</strong> Mode ini ideal untuk foto suasana alam,
                  potret budaya, dan detail kriya bergaya film Fujifilm. Untuk landmark spesifik
                  atau arsip <em>Dulu vs Sekarang</em> (misal Kelimutu, Wae Rebo, Borobudur),
                  tetap utamakan foto asli dari <strong>Folder Pustaka Google Drive</strong>.
                </p>
              )}
            </div>

            <CharacterAssetSelectorBar
              characters={activeBrand.characterAssets}
              selectedCharacterId={selectedCharacterId}
              onSelectCharacterId={setSelectedCharacterId}
              contextHint="photo"
              theme="light"
            />

            <div>
              <label
                htmlFor="photo-prompt-extra"
                className="block text-xs font-semibold text-[#162A47] mb-1"
              >
                Arahan Visual Tambahan (Opsional)
              </label>
              <input
                id="photo-prompt-extra"
                type="text"
                disabled={isGenerating}
                value={customDirection}
                onChange={(e) => setCustomDirection(e.target.value)}
                placeholder={
                  mode === 'product-staging'
                    ? 'Contoh: letakkan produk di meja marmer krem dengan cahaya matahari pagi & bayangan daun'
                    : mode === 'documentary-nusantara'
                    ? 'Contoh: kabut pagi golden hour di pegunungan Flores, warna hangat film Fujifilm, tanpa keramaian turis'
                    : 'Contoh: suasana studio kreatif di Jakarta, meja kayu hangat, ada laptop dan kopi, mood optimis'
                }
                className="w-full h-10 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="https://gemini.google.com/app"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#1A7A62]" />
                  <span>Buka Aplikasi Gemini</span>
                </a>
                <a
                  href="https://labs.google/fx/tools/flow"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#E87D1E]" />
                  <span>Buka Google Flow</span>
                </a>
              </div>

              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGeneratePrompts}
                className="inline-flex items-center gap-2 h-10 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Meracik 3 Konsep Prompt...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>{result ? 'Racik Ulang 3 Konsep' : 'Racik 3 Konsep Prompt Foto'}</span>
                  </>
                )}
              </button>
            </div>

            {error && (
              <p className="text-xs font-semibold text-[#DF5B42]" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* Generated Prompt Concepts */}
          {result && (
            <div className="space-y-3.5">
              {result.artDirectionSummary && (
                <div className="p-3.5 bg-[#E6F4F0]/75 border border-[#1A7A62]/35 rounded-xl text-xs text-[#162A47] leading-relaxed">
                  <strong className="text-[#1A7A62]">Arahan Art Director:</strong>{' '}
                  {result.artDirectionSummary}
                </div>
              )}

              <div className="space-y-3">
                {result.concepts.map((concept, idx) => {
                  const activeLang = promptLangByIdx[idx] ?? 'en';
                  const promptText =
                    activeLang === 'en' ? concept.geminiPromptEn : concept.geminiPromptId;
                  const copyIdEn = `${idx}-en`;
                  const copyIdId = `${idx}-id`;

                  return (
                    <article
                      key={idx}
                      className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="font-mono text-[11px] font-bold text-[#1A7A62]">
                            KONSEP 0{idx + 1} · RASIO {result.aspectRatio} · FOKUS CROP:{' '}
                            {concept.recommendedCropFocus.toUpperCase()}
                          </div>
                          <h4 className="text-sm font-bold text-[#162A47]">
                            {concept.conceptTitle}
                          </h4>
                          <p className="text-xs text-[#475569] leading-relaxed">
                            {concept.moodAndComposition}
                          </p>
                        </div>

                        <div className="inline-flex items-center gap-1 p-0.5 bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg self-start shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setPromptLangByIdx((prev) => ({ ...prev, [idx]: 'en' }))
                            }
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap ${
                              activeLang === 'en'
                                ? 'bg-[#162A47] text-white'
                                : 'text-[#475569] hover:text-[#162A47]'
                            }`}
                          >
                            Prompt EN (Rekomendasi)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPromptLangByIdx((prev) => ({ ...prev, [idx]: 'id' }))
                            }
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap ${
                              activeLang === 'id'
                                ? 'bg-[#162A47] text-white'
                                : 'text-[#475569] hover:text-[#162A47]'
                            }`}
                          >
                            Prompt ID
                          </button>
                        </div>
                      </div>

                      {concept.productAttachTip && (
                        <div className="px-3 py-2 bg-[#FFF7ED] border border-[#E87D1E]/35 rounded-lg text-xs text-[#9A3412]">
                          <strong>Tips Product Staging:</strong> {concept.productAttachTip}
                        </div>
                      )}

                      <div className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
                        <p className="text-xs font-mono text-[#162A47] leading-relaxed whitespace-pre-wrap select-all">
                          {promptText}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyPrompt(
                              idx,
                              'en',
                              concept.geminiPromptEn,
                              concept.recommendedCropFocus
                            )
                          }
                          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap shrink-0"
                        >
                          {copiedKey === copyIdEn ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {copiedKey === copyIdEn ? 'Prompt EN Disalin!' : 'Salin Prompt (EN)'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyPrompt(
                              idx,
                              'id',
                              concept.geminiPromptId,
                              concept.recommendedCropFocus
                            )
                          }
                          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap shrink-0"
                        >
                          {copiedKey === copyIdId ? (
                            <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {copiedKey === copyIdId ? 'Prompt ID Disalin!' : 'Salin Prompt (ID)'}
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Inline Drive Folder Manager Drawer (Edit / Switch / Add with Auto URL-to-ID) */}
        {showFolderManager && (() => {
          const parsedNewId = parseDriveFolderId(newFolderInput);
          const parsedEditId = parseDriveFolderId(editUrlDraft);
          return (
            <div className="px-5 py-3 bg-[#FAF6F0] border-t border-[#E6DFD5] space-y-2.5 text-xs shrink-0 max-h-64 overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[#162A47]">
                    Atur / Tambah Link Folder Pustaka Google Drive
                  </span>
                  <p className="text-[11px] text-[#64748B]">
                    Tempel link folder Google Drive apa saja — otomatis dikonversi menjadi ID folder sesuai struktur aplikasi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFolderManager(false)}
                  className="text-[11px] font-semibold text-[#64748B] hover:text-[#162A47]"
                >
                  Tutup Panel
                </button>
              </div>

              {/* Saved folders list */}
              <div className="space-y-1.5">
                {savedFolders.map((folder) => {
                  const isActive = folder.id === activeRootFolderId;
                  const isEditing = editingFolderId === folder.id;

                  if (isEditing) {
                    return (
                      <div
                        key={folder.id}
                        className="p-2 bg-white border border-[#E87D1E]/50 rounded-lg space-y-1.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                          <input
                            type="text"
                            value={editLabelDraft}
                            onChange={(e) => setEditLabelDraft(e.target.value)}
                            placeholder="Nama / Label Folder"
                            className="h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={editUrlDraft}
                            onChange={(e) => setEditUrlDraft(e.target.value)}
                            placeholder="Tempel link folder Google Drive atau ID..."
                            className="sm:col-span-2 h-8 px-2.5 text-xs font-mono text-[#162A47] bg-white border border-[#DDD4C7] rounded-md focus:border-[#E87D1E] focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-mono">
                            {parsedEditId ? (
                              <span className="text-[#1A7A62] font-semibold">
                                ✓ ID Folder otomatis: {parsedEditId}
                              </span>
                            ) : (
                              <span className="text-[#DF5B42]">Link / ID belum valid</span>
                            )}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!parsedEditId}
                              onClick={() => handleSaveEditedDriveFolder(folder.id)}
                              className="h-7 px-2.5 text-[11px] font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md disabled:opacity-50"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingFolderId(null)}
                              className="h-7 px-2 text-[11px] font-semibold text-[#64748B] bg-white border border-[#DDD4C7] rounded-md"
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
                      className={`flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${
                        isActive
                          ? 'bg-[#EEF7F4] border-[#1A7A62]/45'
                          : 'bg-white border-[#E6DFD5]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          refreshDriveState(folder.id);
                          onNotify(`Folder aktif diubah ke "${folder.label}".`);
                        }}
                        className="flex items-center gap-2 min-w-0 text-left flex-1"
                      >
                        <Folder
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-[#1A7A62]' : 'text-[#E87D1E]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-[#162A47] truncate">
                              {folder.label}
                            </span>
                            {isActive && (
                              <span className="text-[10px] font-bold text-[#1A7A62] bg-white border border-[#1A7A62]/30 px-1.5 rounded">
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
                          title="Buka folder ini di Google Drive"
                          className="p-1 text-[#64748B] hover:text-[#D26D14] bg-white border border-[#DDD4C7] rounded-md"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFolderId(folder.id);
                            setEditLabelDraft(folder.label);
                            setEditUrlDraft(buildDriveFolderUrl(folder.id));
                          }}
                          className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {savedFolders.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteDriveFolder(folder)}
                            title="Hapus folder ini dari daftar"
                            aria-label="Hapus folder ini dari daftar"
                            className="p-1 text-[#64748B] hover:text-[#DF5B42] bg-white border border-[#DDD4C7] rounded-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add new Drive folder form */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 pt-1">
                <input
                  type="text"
                  value={newFolderLabel}
                  onChange={(e) => setNewFolderLabel(e.target.value)}
                  placeholder="Label folder (opsional, mis. Brand X)"
                  className="sm:w-44 h-8 px-2.5 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
                <input
                  type="text"
                  value={newFolderInput}
                  onChange={(e) => setNewFolderInput(e.target.value)}
                  placeholder="Tempel link Google Drive baru atau ID folder..."
                  className="flex-1 h-8 px-2.5 text-xs font-mono text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!parsedNewId}
                  onClick={handleAddDriveFolder}
                  className="inline-flex items-center justify-center gap-1 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Link</span>
                </button>
              </div>
              {newFolderInput.trim() && (
                <div className="text-[11px]">
                  {parsedNewId ? (
                    <span className="font-mono text-[#1A7A62] font-semibold">
                      ✓ Otomatis dikonversi ke ID Folder: {parsedNewId}
                    </span>
                  ) : (
                    <span className="text-[#DF5B42] font-medium">
                      Link / ID belum valid — tempel URL folder Google Drive lengkap atau ID folder.
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* Footer: Drive Folder Link + Instant Upload of Generated Photo from Gemini / Flow */}
        <div className="px-5 py-3.5 bg-white border-t border-[#E6DFD5] flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <Camera className="w-4 h-4 text-[#1A7A62] shrink-0" />
              <span>
                Sudah unduh foto dari Gemini / Flow? Simpan ke Drive atau pasang langsung ke{' '}
                <strong>{targetLabel}</strong>:
              </span>
            </div>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#475569] cursor-pointer select-none pl-6">
              <input
                type="checkbox"
                checked={saveToVault}
                onChange={(e) => setSaveToVault(e.target.checked)}
                className="w-3.5 h-3.5 rounded accent-[#1A7A62]"
              />
              <span>Sekaligus simpan salinan ke Pustaka Foto (Cloud Vault)</span>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-lg border border-[#1A7A62]/40 bg-[#E6F4F0] overflow-hidden">
              <a
                href={driveTarget.folderUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`Buka ${driveTarget.isBrandSubfolder ? `subfolder ${driveTarget.folderName}` : driveTarget.folderName} di Google Drive (${driveTarget.folderUrl})`}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#14634F] hover:bg-[#D5ECE6] transition-colors whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#1A7A62]" />
                <span>
                  {driveTarget.isBrandSubfolder
                    ? `Folder Drive · ${driveTarget.folderName}`
                    : 'Buka Folder Pustaka'}
                </span>
                <ExternalLink className="w-3 h-3 opacity-80" />
              </a>
              <button
                type="button"
                onClick={() => setShowFolderManager((v) => !v)}
                title="Edit atau tambah link folder Google Drive"
                aria-label="Edit atau tambah link folder Google Drive"
                className={`inline-flex items-center justify-center h-9 px-2 border-l border-[#1A7A62]/30 transition-colors ${
                  showFolderManager
                    ? 'bg-[#162A47] text-white'
                    : 'text-[#14634F] hover:bg-[#D5ECE6]'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <label className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg cursor-pointer whitespace-nowrap shrink-0">
              {isUploadingPhoto ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Memasang Foto...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  <span>Upload Hasil Foto ke Poster</span>
                </>
              )}
              <input
                type="file"
                disabled={isUploadingPhoto}
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3 text-xs font-semibold text-[#475569] hover:text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg whitespace-nowrap shrink-0"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
