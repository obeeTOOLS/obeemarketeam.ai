import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CopyPlus,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getBrandVisualIdentity,
  type BrandBrain,
  type ContentQueueItem,
  type QueueVisualDraft,
} from '../shared/marketingTypes';

export interface BulkTransferBrandOptions {
  targetBrand: BrandBrain;
  mode: 'move' | 'copy';
  resetStatusToDraft: boolean;
  clearOldVisuals: boolean;
  replaceBrandMentions: boolean;
  switchToTargetBrand: boolean;
}

interface BulkTransferBrandModalProps {
  open: boolean;
  selectedItems: ContentQueueItem[];
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  onClose: () => void;
  onConfirm: (options: BulkTransferBrandOptions) => void;
}

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function compactBrandTag(name: string): string {
  return name.replace(/[^a-zA-Z0-9]/g, '');
}

function replaceTextBrandMentions(
  text: string,
  sourceBrandName: string,
  sourceHandle: string | undefined,
  targetBrandName: string,
  targetHandle: string | undefined
): string {
  if (!text) return text;
  let out = text;

  const cleanSourceHandle = (sourceHandle || '').trim().replace(/^@+/, '');
  const cleanTargetHandle = (targetHandle || '').trim().replace(/^@+/, '');
  if (cleanSourceHandle && cleanTargetHandle && cleanSourceHandle.toLowerCase() !== cleanTargetHandle.toLowerCase()) {
    out = out.replace(
      new RegExp(`@${escapeRegExp(cleanSourceHandle)}\\b`, 'gi'),
      `@${cleanTargetHandle}`
    );
  }

  const sourceTag = compactBrandTag(sourceBrandName);
  const targetTag = compactBrandTag(targetBrandName);
  if (sourceTag.length >= 3 && targetTag.length >= 2 && sourceTag.toLowerCase() !== targetTag.toLowerCase()) {
    out = out.replace(
      new RegExp(`#${escapeRegExp(sourceTag)}\\b`, 'gi'),
      `#${targetTag}`
    );
  }

  const trimmedSource = sourceBrandName.trim();
  const trimmedTarget = targetBrandName.trim();
  if (trimmedSource.length >= 3 && trimmedTarget && trimmedSource.toLowerCase() !== trimmedTarget.toLowerCase()) {
    out = out.replace(
      new RegExp(`\\b${escapeRegExp(trimmedSource)}\\b`, 'gi'),
      trimmedTarget
    );
  }

  return out;
}

/**
 * Pure transformer that prepares a ContentQueueItem for Moving or Copying into a
 * different BrandBrain with full safety guardrails (canceling stale auto-publish/review
 * bindings, optionally clearing old brand-bound posters while keeping slide text drafts
 * aligned to the target BrandBrain visual identity, and swapping old @handle/brand mentions).
 */
export function transformQueueItemForBrandTransfer(
  item: ContentQueueItem,
  index: number,
  allBrands: BrandBrain[],
  options: BulkTransferBrandOptions
): ContentQueueItem {
  const nowIso = new Date().toISOString();
  const { targetBrand, mode, resetStatusToDraft, clearOldVisuals, replaceBrandMentions } = options;
  const targetVisual = getBrandVisualIdentity(targetBrand);

  const sourceBrand = allBrands.find(
    (b) => b.brandName.trim().toLowerCase() === item.brandName.trim().toLowerCase()
  );
  const sourceHandle = sourceBrand?.visualIdentity?.watermarkHandle;
  const targetHandle = targetBrand.visualIdentity?.watermarkHandle;

  const swap = (val: string) =>
    replaceBrandMentions
      ? replaceTextBrandMentions(val, item.brandName, sourceHandle, targetBrand.brandName, targetHandle)
      : val;

  const nextTitle = swap(item.title);
  const nextBody = swap(item.body || '');
  const nextSummary = swap(item.metadataSummary || '');
  const nextTiktokCaption =
    typeof item.tiktokCaption === 'string' ? swap(item.tiktokCaption) : item.tiktokCaption;

  let nextVisualDraft: QueueVisualDraft | undefined = item.visualDraft;
  if (item.visualDraft) {
    const baseDraft = item.visualDraft;
    const nextSingle = baseDraft.single
      ? {
          ...baseDraft.single,
          badgeText: swap(baseDraft.single.badgeText || ''),
          headline: swap(baseDraft.single.headline || ''),
          subcopy: swap(baseDraft.single.subcopy || ''),
          ctaText: swap(baseDraft.single.ctaText || ''),
        }
      : undefined;

    const nextCarousel = baseDraft.carousel
      ? {
          ...baseDraft.carousel,
          slides: baseDraft.carousel.slides.map((slide) => {
            const cleanedSlide = {
              ...slide,
              kicker: swap(slide.kicker || ''),
              headline: swap(slide.headline || ''),
              body: swap(slide.body || ''),
              ...(typeof slide.photoCredit === 'string'
                ? { photoCredit: swap(slide.photoCredit) }
                : {}),
            };
            if (clearOldVisuals) {
              delete cleanedSlide.renderedImageUrl;
              delete cleanedSlide.renderedHash;
              delete cleanedSlide.preservedSavedImageUrl;
            }
            return cleanedSlide;
          }),
        }
      : undefined;

    nextVisualDraft = {
      ...baseDraft,
      theme: clearOldVisuals ? 'brand-guideline' : baseDraft.theme,
      layoutStyle: clearOldVisuals ? targetVisual.layoutStyle : baseDraft.layoutStyle,
      fontStyle: clearOldVisuals ? targetVisual.fontStyle : baseDraft.fontStyle,
      ...(nextSingle ? { single: nextSingle } : {}),
      ...(nextCarousel ? { carousel: nextCarousel } : {}),
      savedAt: nowIso,
    };
  }

  const shouldResetSafety = mode === 'copy' || resetStatusToDraft;
  const randSuffix = Math.random().toString(36).slice(2, 6);
  const nextId = mode === 'copy' ? `q_copy_${Date.now()}_${index}_${randSuffix}` : item.id;

  const transformed: ContentQueueItem = {
    ...item,
    id: nextId,
    brandName: targetBrand.brandName,
    title: nextTitle,
    body: nextBody,
    metadataSummary: nextSummary,
    tiktokCaption: nextTiktokCaption,
    visualDraft: nextVisualDraft,
    status: shouldResetSafety ? 'Draft' : item.status,
    autoPublishEnabled: shouldResetSafety ? false : item.autoPublishEnabled,
    approvalState: 'none',
    revisionCount: mode === 'copy' ? 0 : item.revisionCount,
    updatedAt: nowIso,
  };

  // Clear old brand-specific bindings & review/publish history so nothing leaks to the new brand
  delete transformed.campaignId;
  delete transformed.instagramUserTags;
  delete transformed.instagramCollaborators;
  delete transformed.reviewNotes;
  delete transformed.reviewedBy;
  delete transformed.reviewedAt;

  if (shouldResetSafety) {
    delete transformed.cloudScheduleMessageId;
    delete transformed.cloudScheduleAtIso;
    delete transformed.autoPublishError;
    delete transformed.autoPublishLockId;
    delete transformed.autoPublishLockedUntil;
    delete transformed.publishedAt;
    delete transformed.publishedUrl;
  }

  if (clearOldVisuals) {
    delete transformed.imageUrl;
    delete transformed.carouselImageUrls;
  }

  return transformed;
}

export const BulkTransferBrandModal: React.FC<BulkTransferBrandModalProps> = ({
  open,
  selectedItems,
  brands,
  activeBrand,
  onClose,
  onConfirm,
}) => {
  const sourceBrandNames = useMemo(
    () =>
      Array.from(
        new Set(selectedItems.map((it) => it.brandName.trim()).filter(Boolean))
      ),
    [selectedItems]
  );

  const defaultTargetBrandId = useMemo(() => {
    const singleSourceLower =
      sourceBrandNames.length === 1 ? sourceBrandNames[0].toLowerCase() : null;
    const preferredDifferent = brands.find(
      (b) =>
        singleSourceLower
          ? b.brandName.trim().toLowerCase() !== singleSourceLower
          : b.id !== activeBrand.id
    );
    return preferredDifferent?.id ?? brands[0]?.id ?? '';
  }, [brands, sourceBrandNames, activeBrand.id]);

  const [targetBrandId, setTargetBrandId] = useState<string>(defaultTargetBrandId);
  const [mode, setMode] = useState<'move' | 'copy'>('move');
  const [resetStatusToDraft, setResetStatusToDraft] = useState<boolean>(true);
  const [clearOldVisuals, setClearOldVisuals] = useState<boolean>(true);
  const [replaceBrandMentions, setReplaceBrandMentions] = useState<boolean>(true);
  const [switchToTargetBrand, setSwitchToTargetBrand] = useState<boolean>(true);

  useEffect(() => {
    if (!open) return;
    setTargetBrandId(defaultTargetBrandId);
    setMode('move');
    setResetStatusToDraft(true);
    setClearOldVisuals(true);
    setReplaceBrandMentions(true);
    setSwitchToTargetBrand(true);
  }, [open, defaultTargetBrandId]);

  if (!open) return null;

  const targetBrand = brands.find((b) => b.id === targetBrandId) ?? null;
  const targetVisual = targetBrand ? getBrandVisualIdentity(targetBrand) : null;

  const scheduledOrAutoCount = selectedItems.filter(
    (it) =>
      it.status === 'Scheduled' ||
      Boolean(it.autoPublishEnabled) ||
      Boolean(it.cloudScheduleMessageId)
  ).length;

  const itemsAlreadyInTargetCount = targetBrand
    ? selectedItems.filter(
        (it) => it.brandName.trim().toLowerCase() === targetBrand.brandName.trim().toLowerCase()
      ).length
    : 0;

  const allAlreadyInTargetOnMove =
    mode === 'move' && targetBrand !== null && itemsAlreadyInTargetCount === selectedItems.length;

  const canSubmit = Boolean(targetBrand) && selectedItems.length > 0 && !allAlreadyInTargetOnMove;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1E33]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-transfer-brand-title"
    >
      <div className="bg-white border border-[#E6DFD5] rounded-2xl shadow-xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#162A47] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#E87D1E]/20 border border-[#E87D1E]/40 flex items-center justify-center shrink-0">
              <ArrowRightLeft className="w-4 h-4 text-[#F59E3F]" />
            </div>
            <div className="min-w-0">
              <h3 id="bulk-transfer-brand-title" className="text-sm font-bold truncate">
                Pindah / Salin Konten ke Brand Brain Lain
              </h3>
              <p className="text-[11px] text-white/75 truncate">
                {selectedItems.length} konten terpilih dari{' '}
                {sourceBrandNames.length === 1
                  ? sourceBrandNames[0]
                  : `${sourceBrandNames.length} brand`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {brands.length < 2 && (
            <div className="p-3.5 rounded-xl bg-[#FFF7EC] border border-[#E87D1E]/40 text-xs text-[#7C3A06] flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#E87D1E] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Saat ini baru tersedia <strong>1 Brand Brain</strong> di workspace ini. Anda tetap
                bisa menduplikat konten sebagai cadangan, atau buat Brand Brain baru terlebih dahulu
                di tab <strong>Brand Brain</strong> untuk mengalihkan konten lintas brand.
              </p>
            </div>
          )}

          {/* Mode selector */}
          <div className="space-y-2">
            <span className="block text-xs font-bold text-[#162A47]">1. Pilih Mode Aksi</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('move')}
                className={`text-left p-3 rounded-xl border transition-all ${
                  mode === 'move'
                    ? 'bg-[#FFF7EC] border-[#E87D1E] ring-1 ring-[#E87D1E]/30'
                    : 'bg-white border-[#DDD4C7] hover:bg-[#FAF6F0]'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#162A47]">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#E87D1E]" />
                  <span>Pindahkan (Move)</span>
                </div>
                <p className="text-[11px] text-[#475569] mt-1 leading-relaxed">
                  Alihkan ke Brand tujuan dan hilangkan dari antrean brand asal.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('copy')}
                className={`text-left p-3 rounded-xl border transition-all ${
                  mode === 'copy'
                    ? 'bg-[#F0FAF7] border-[#1A7A62] ring-1 ring-[#1A7A62]/30'
                    : 'bg-white border-[#DDD4C7] hover:bg-[#FAF6F0]'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#162A47]">
                  <CopyPlus className="w-3.5 h-3.5 text-[#1A7A62]" />
                  <span>Duplikat (Copy)</span>
                </div>
                <p className="text-[11px] text-[#475569] mt-1 leading-relaxed">
                  Buat salinan baru di Brand tujuan tanpa menghapus versi aslinya.
                </p>
              </button>
            </div>
          </div>

          {/* Target Brand selector */}
          <div className="space-y-2">
            <label htmlFor="bulk-transfer-target-brand" className="block text-xs font-bold text-[#162A47]">
              2. Pilih Brand Brain Tujuan
            </label>
            <select
              id="bulk-transfer-target-brand"
              value={targetBrandId}
              onChange={(e) => setTargetBrandId(e.target.value)}
              className="w-full h-10 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            >
              {brands.map((brand) => {
                const isSameAsSingleSource =
                  sourceBrandNames.length === 1 &&
                  brand.brandName.trim().toLowerCase() === sourceBrandNames[0].toLowerCase();
                return (
                  <option key={brand.id} value={brand.id}>
                    {brand.brandName}
                    {brand.visualIdentity?.watermarkHandle
                      ? ` (${brand.visualIdentity.watermarkHandle})`
                      : ''}
                    {isSameAsSingleSource ? ' — Brand Asal Saat Ini' : ''}
                  </option>
                );
              })}
            </select>

            {targetBrand && targetVisual && (
              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DFD5] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#162A47] truncate">
                    {targetBrand.brandName}
                    {targetVisual.watermarkHandle ? (
                      <span className="ml-1.5 font-mono text-[11px] font-medium text-[#64748B]">
                        {targetVisual.watermarkHandle}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                    {targetBrand.industryNiche}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0" title="Palet Visual Brand Tujuan">
                  <span
                    className="w-5 h-5 rounded-md border border-[#CBD5E1]"
                    style={{ backgroundColor: targetVisual.primaryColor }}
                  />
                  <span
                    className="w-5 h-5 rounded-md border border-[#CBD5E1]"
                    style={{ backgroundColor: targetVisual.accentColor }}
                  />
                  <span
                    className="w-5 h-5 rounded-md border border-[#CBD5E1]"
                    style={{ backgroundColor: targetVisual.textColor }}
                  />
                </div>
              </div>
            )}

            {allAlreadyInTargetOnMove && (
              <p className="text-[11px] font-medium text-[#DF5B42]">
                Semua konten terpilih sudah berada di Brand tujuan ini. Pilih Brand Brain lain atau
                gunakan mode <strong>Duplikat (Copy)</strong>.
              </p>
            )}
          </div>

          {/* Safety warning if any scheduled/auto-publish */}
          {scheduledOrAutoCount > 0 && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#DF5B42]/40 text-xs text-[#991B1B] flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#DF5B42] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Ada <strong>{scheduledOrAutoCount} konten</strong> yang berstatus{' '}
                <strong>Scheduled / Auto-Publish aktif</strong>. Mengaktifkan reset ke{' '}
                <strong>Draft</strong> akan otomatis membatalkan jadwal webhook lama agar konten
                tidak salah terposting ke akun brand sebelumnya.
              </p>
            </div>
          )}

          {/* Guardrails & Options */}
          <div className="space-y-2.5">
            <span className="block text-xs font-bold text-[#162A47]">
              3. Pengaman &amp; Penyesuaian Otomatis (0 Kredit AI)
            </span>

            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[#E6DFD5] bg-white hover:bg-[#FAF6F0]/60 cursor-pointer">
              <input
                type="checkbox"
                checked={mode === 'copy' ? true : resetStatusToDraft}
                disabled={mode === 'copy'}
                onChange={(e) => setResetStatusToDraft(e.target.checked)}
                className="mt-0.5 accent-[#162A47]"
              />
              <span className="text-xs text-[#334155] leading-relaxed">
                <strong className="text-[#162A47]">
                  Reset status ke Draft &amp; batalkan Auto-Publish lama
                </strong>
                <span className="block text-[11px] text-[#64748B]">
                  Mencegah konten otomatis terkirim ke webhook/akun media sosial brand lama sebelum
                  Anda tinjau ulang.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[#E6DFD5] bg-white hover:bg-[#FAF6F0]/60 cursor-pointer">
              <input
                type="checkbox"
                checked={clearOldVisuals}
                onChange={(e) => setClearOldVisuals(e.target.checked)}
                className="mt-0.5 accent-[#162A47]"
              />
              <span className="text-xs text-[#334155] leading-relaxed">
                <strong className="text-[#162A47]">
                  Lepas poster lama &amp; samakan gaya visualDraft ke Brand tujuan
                </strong>
                <span className="block text-[11px] text-[#64748B]">
                  Menghapus gambar render lama (logo/warna brand sebelumnya) sambil tetap menyimpan
                  teks slide agar tinggal klik <em>Render Ulang</em>.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[#E6DFD5] bg-white hover:bg-[#FAF6F0]/60 cursor-pointer">
              <input
                type="checkbox"
                checked={replaceBrandMentions}
                onChange={(e) => setReplaceBrandMentions(e.target.checked)}
                className="mt-0.5 accent-[#162A47]"
              />
              <span className="text-xs text-[#334155] leading-relaxed">
                <strong className="text-[#162A47]">
                  Ganti otomatis nama brand, #hashtag &amp; @handle lama di naskah
                </strong>
                <span className="block text-[11px] text-[#64748B]">
                  Menyesuaikan penyebutan nama brand dan handle lama pada judul, caption, dan teks
                  slide ke milik Brand tujuan.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[#E6DFD5] bg-white hover:bg-[#FAF6F0]/60 cursor-pointer">
              <input
                type="checkbox"
                checked={switchToTargetBrand}
                onChange={(e) => setSwitchToTargetBrand(e.target.checked)}
                className="mt-0.5 accent-[#162A47]"
              />
              <span className="text-xs text-[#334155] leading-relaxed">
                <strong className="text-[#162A47]">
                  Langsung buka antrean milik Brand tujuan setelah selesai
                </strong>
              </span>
            </label>
          </div>

          {/* Preview list */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#64748B]">
              Konten yang akan diproses ({selectedItems.length}):
            </span>
            <div className="rounded-xl border border-[#E6DFD5] bg-[#FAF6F0] divide-y divide-[#E6DFD5]">
              {selectedItems.slice(0, 4).map((it) => (
                <div key={it.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#162A47] truncate">{it.title}</span>
                  <span className="font-mono text-[10px] text-[#64748B] shrink-0">
                    {it.brandName} · {it.status}
                  </span>
                </div>
              ))}
              {selectedItems.length > 4 && (
                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#64748B]">
                  + {selectedItems.length - 4} konten lainnya
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#FAF6F0] border-t border-[#E6DFD5] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 text-xs font-semibold text-[#475569] hover:text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              if (!targetBrand) return;
              onConfirm({
                targetBrand,
                mode,
                resetStatusToDraft: mode === 'copy' ? true : resetStatusToDraft,
                clearOldVisuals,
                replaceBrandMentions,
                switchToTargetBrand,
              });
            }}
            className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-bold text-white bg-[#162A47] hover:bg-[#0F1E33] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            {mode === 'move' ? (
              <ArrowRightLeft className="w-3.5 h-3.5 text-[#F59E3F]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#5EEAD4]" />
            )}
            <span>
              {mode === 'move'
                ? `Pindahkan ${selectedItems.length} Konten`
                : `Duplikat ${selectedItems.length} Konten`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
