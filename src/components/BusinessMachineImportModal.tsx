import {
  AlertCircle,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileJson,
  PackageCheck,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  appendBusinessMachineProductToBrand,
  buildQueueItemsFromBusinessMachine,
  BUSINESS_MACHINE_SAMPLE_JSON,
  parseBusinessMachinePackage,
  type BusinessMachineImportItemPreview,
} from '../lib/businessMachineBridge';
import type { BrandBrain, ContentQueueItem } from '../shared/marketingTypes';

interface BusinessMachineImportModalProps {
  brands: BrandBrain[];
  defaultBrand: BrandBrain;
  onAddItems: (items: ContentQueueItem[]) => void;
  onSaveBrand?: (brand: BrandBrain) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

export function BusinessMachineImportModal({
  brands,
  defaultBrand,
  onAddItems,
  onSaveBrand,
  onNotify,
  onClose,
}: BusinessMachineImportModalProps) {
  const [rawJson, setRawJson] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedBrandId, setSelectedBrandId] = useState<string>(defaultBrand.id);
  const [brandManuallyChosen, setBrandManuallyChosen] = useState(false);
  const [appendProductToBrand, setAppendProductToBrand] = useState(true);
  const [deselectedTempIds, setDeselectedTempIds] = useState<Record<string, boolean>>({});
  const [showFormatSample, setShowFormatSample] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parseResult = useMemo(() => {
    if (!rawJson.trim()) return null;
    return parseBusinessMachinePackage(rawJson);
  }, [rawJson]);

  const effectiveBrandId = useMemo(() => {
    if (brandManuallyChosen) return selectedBrandId;
    const suggested = parseResult?.suggestedBrandName?.trim().toLowerCase();
    if (suggested) {
      const matched = brands.find((b) => b.brandName.trim().toLowerCase() === suggested);
      if (matched) return matched.id;
    }
    return selectedBrandId;
  }, [brandManuallyChosen, selectedBrandId, parseResult?.suggestedBrandName, brands]);

  const targetBrand = useMemo(
    () => brands.find((b) => b.id === effectiveBrandId) ?? defaultBrand,
    [brands, effectiveBrandId, defaultBrand]
  );

  const selectedItems = useMemo<BusinessMachineImportItemPreview[]>(() => {
    if (!parseResult?.ok) return [];
    return parseResult.items.filter((item) => !deselectedTempIds[item.tempId]);
  }, [parseResult, deselectedTempIds]);

  const handleLoadJsonText = (text: string, fileName?: string) => {
    setRawJson(text);
    setUploadedFileName(fileName ?? null);
    setDeselectedTempIds({});
  };

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleLoadJsonText(reader.result, file.name);
      }
    };
    reader.readAsText(file);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    handleFileSelected(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
  };

  const toggleItemSelection = (tempId: string) => {
    setDeselectedTempIds((prev) => ({
      ...prev,
      [tempId]: !prev[tempId],
    }));
  };

  const handleSelectAll = (checked: boolean) => {
    if (!parseResult?.ok) return;
    if (checked) {
      setDeselectedTempIds({});
    } else {
      const allOff: Record<string, boolean> = {};
      for (const item of parseResult.items) {
        allOff[item.tempId] = true;
      }
      setDeselectedTempIds(allOff);
    }
  };

  const canImport = Boolean(
    parseResult?.ok &&
      (selectedItems.length > 0 || (parseResult.product && appendProductToBrand && onSaveBrand))
  );

  const handleConfirmImport = () => {
    if (!parseResult?.ok) return;

    let addedQueueCount = 0;
    if (selectedItems.length > 0) {
      const queueItems = buildQueueItemsFromBusinessMachine(selectedItems, targetBrand.brandName);
      onAddItems(queueItems);
      addedQueueCount = queueItems.length;
    }

    let brandUpdatedLabel = '';
    if (parseResult.product && appendProductToBrand && onSaveBrand) {
      const { updatedBrand, addedToProductDetails, addedToShowcase } =
        appendBusinessMachineProductToBrand(targetBrand, parseResult.product);
      if (addedToProductDetails || addedToShowcase) {
        onSaveBrand(updatedBrand);
        brandUpdatedLabel = ` & info produk ditambahkan ke Brand Brain "${targetBrand.brandName}"`;
      }
    }

    if (addedQueueCount > 0) {
      onNotify(
        `${addedQueueCount} konten dari obee Business Machine berhasil diimpor sebagai Draft${brandUpdatedLabel}.`
      );
    } else if (brandUpdatedLabel) {
      onNotify(`Info produk dari obee Business Machine berhasil ditambahkan ke Brand Brain "${targetBrand.brandName}".`);
    } else {
      onNotify('Tidak ada perubahan baru yang diimpor (info produk sudah tercatat di Brand Brain).');
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1C31]/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white border border-[#E6DFD5] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#162A47] px-5 py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#F28C28] shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-white truncate">
                Impor Paket obee Business Machine (.json)
              </h2>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Masukkan hasil Modul 02–03 (Meta Ads, Konten Instagram & info produk/checkout) langsung ke Content Queue sebagai <strong>Draft</strong> aman.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Upload / Dropzone + Paste */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`md:col-span-5 rounded-xl border-2 border-dashed p-4 flex flex-col items-center justify-center text-center transition-colors ${
                isDragging
                  ? 'border-[#0F766E] bg-[#F0FDFA]'
                  : 'border-[#CBD5E1] bg-[#FAF8F5] hover:border-[#162A47]/40'
              }`}
            >
              <FileJson className="w-8 h-8 text-[#0F766E] mb-2" />
              <p className="text-xs font-semibold text-[#162A47]">
                {uploadedFileName ? uploadedFileName : 'Unggah File .json Business Machine'}
              </p>
              <p className="text-[11px] text-[#64748B] mt-1">
                Seret file ke sini atau klik tombol di bawah.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1F3A5F] rounded-lg"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Pilih File .json</span>
              </button>
            </div>

            <div className="md:col-span-7 flex flex-col">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#162A47]">
                  Atau Tempel JSON Langsung
                </label>
                {rawJson.trim() && (
                  <button
                    type="button"
                    onClick={() => handleLoadJsonText('')}
                    className="text-[11px] font-medium text-[#64748B] hover:text-[#B91C1C]"
                  >
                    Bersihkan
                  </button>
                )}
              </div>
              <textarea
                value={rawJson}
                onChange={(e) => handleLoadJsonText(e.target.value)}
                rows={6}
                placeholder='Tempel JSON dari tombol "Ekspor ke MARKETEAM (.json)" di obee Business Machine...'
                className="w-full flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-xs font-mono text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E] resize-y"
              />
            </div>
          </div>

          {/* Expandable Sample Format */}
          <div className="border border-[#E6DFD5] rounded-xl bg-[#FAF8F5] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowFormatSample((prev) => !prev)}
              className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-[#475569] hover:text-[#162A47]"
            >
              <span>Lihat contoh struktur JSON yang didukung (Modul 02 & Modul 03)</span>
              {showFormatSample ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
            {showFormatSample && (
              <div className="px-3.5 pb-3 space-y-2 border-t border-[#E6DFD5]">
                <pre className="mt-2 p-2.5 rounded-lg bg-[#0F172A] text-[#E2E8F0] text-[11px] font-mono overflow-x-auto max-h-44">
                  {BUSINESS_MACHINE_SAMPLE_JSON}
                </pre>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleLoadJsonText(BUSINESS_MACHINE_SAMPLE_JSON, 'contoh-paket.json')}
                    className="text-[11px] font-semibold text-[#0F766E] hover:underline"
                  >
                    Uji dengan Contoh JSON Ini
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Parse Error */}
          {parseResult && !parseResult.ok && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5 text-xs text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">JSON belum bisa dibaca</p>
                <p className="mt-0.5 text-[#B91C1C]">{parseResult.error}</p>
              </div>
            </div>
          )}

          {/* Valid Preview */}
          {parseResult?.ok && (
            <div className="space-y-4 pt-1">
              {/* Target Brand Selector */}
              <div className="rounded-xl border border-[#E6DFD5] bg-[#F8FAFC] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#162A47]">
                    Target Brand Brain di MARKETEAM
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Semua konten Draft yang diimpor akan ditautkan ke brand ini.
                  </p>
                </div>
                <select
                  value={targetBrand.id}
                  onChange={(e) => {
                    setBrandManuallyChosen(true);
                    setSelectedBrandId(e.target.value);
                  }}
                  className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#162A47] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 min-w-[200px]"
                >
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.brandName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Product Offer Card (Non-Destructive Append Option) */}
              {parseResult.product && (
                <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#0F766E]">
                        <PackageCheck className="w-3.5 h-3.5" />
                        <span>Info Produk & Penawaran Terdeteksi</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#162A47] mt-1">
                        {parseResult.product.title}
                        {parseResult.product.format ? (
                          <span className="ml-2 text-xs font-medium text-[#475569]">
                            ({parseResult.product.format})
                          </span>
                        ) : null}
                      </h3>
                      {(parseResult.product.promoPrice || parseResult.product.normalPrice) && (
                        <p className="text-xs text-[#0F766E] font-semibold mt-0.5">
                          {parseResult.product.promoPrice
                            ? `Promo: ${parseResult.product.promoPrice}`
                            : ''}
                          {parseResult.product.promoPrice && parseResult.product.normalPrice
                            ? ' · '
                            : ''}
                          {parseResult.product.normalPrice
                            ? `Normal: ${parseResult.product.normalPrice}`
                            : ''}
                        </p>
                      )}
                      {parseResult.product.usp && (
                        <p className="text-xs text-[#334155] mt-1">{parseResult.product.usp}</p>
                      )}
                      {parseResult.product.checkoutUrl && (
                        <a
                          href={parseResult.product.checkoutUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#162A47] hover:text-[#0F766E] underline break-all"
                        >
                          <span>{parseResult.product.checkoutUrl}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </div>
                  </div>

                  {onSaveBrand && (
                    <label className="pt-2 border-t border-[#99F6E4]/80 flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={appendProductToBrand}
                        onChange={(e) => setAppendProductToBrand(e.target.checked)}
                        className="mt-0.5 rounded border-[#0F766E] text-[#0F766E] focus:ring-[#0F766E]"
                      />
                      <span className="text-xs text-[#134E4A] leading-snug">
                        <strong>Tambahkan info produk & link checkout ke Brand Brain "{targetBrand.brandName}"</strong>{' '}
                        (mode aman: hanya menambah di bagian Produk & Showcase tanpa menimpa data lama).
                      </span>
                    </label>
                  )}
                </div>
              )}

              {/* Content Items Preview */}
              {parseResult.items.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
                      <span className="text-xs font-bold text-[#162A47]">
                        {selectedItems.length} dari {parseResult.items.length} Konten Siap Masuk Queue (Status: Draft)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => handleSelectAll(true)}
                        className="font-semibold text-[#0F766E] hover:underline"
                      >
                        Pilih Semua
                      </button>
                      <span className="text-[#CBD5E1]">·</span>
                      <button
                        type="button"
                        onClick={() => handleSelectAll(false)}
                        className="font-semibold text-[#64748B] hover:underline"
                      >
                        Kosongkan
                      </button>
                    </div>
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-[#E6DFD5] border border-[#E6DFD5] rounded-xl bg-white">
                    {parseResult.items.map((item) => {
                      const isChecked = !deselectedTempIds[item.tempId];
                      const isMetaAds = item.channel.toLowerCase().includes('ads');
                      return (
                        <label
                          key={item.tempId}
                          className={`flex items-start gap-3 p-3 cursor-pointer transition-colors ${
                            isChecked ? 'bg-white hover:bg-[#FAF8F5]' : 'bg-[#F8FAFC] opacity-60'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleItemSelection(item.tempId)}
                            className="mt-1 rounded border-[#CBD5E1] text-[#0F766E] focus:ring-[#0F766E]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                                  isMetaAds
                                    ? 'bg-[#EEF2FF] text-[#3730A3]'
                                    : 'bg-[#ECFDF5] text-[#065F46]'
                                }`}
                              >
                                {item.channel}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569] text-[10px] font-semibold">
                                {item.contentType}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[10px] font-semibold">
                                Draft
                              </span>
                            </div>
                            <p className="text-xs font-bold text-[#162A47] mt-1 truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#475569] mt-0.5 line-clamp-2 whitespace-pre-line">
                              {item.body}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Zero-Damage Reassurance */}
              <div className="flex items-center gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 text-[11px] text-[#475569]">
                <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span>
                  Mode aman aktif: konten baru masuk sebagai <strong>Draft</strong> (Auto-Publish nonaktif). Jadwal aktif & konten lama tidak tersentuh.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#FAF6F0] border-t border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#475569]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!canImport}
            onClick={handleConfirmImport}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#E87D1E] hover:bg-[#D26D14] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-white shadow-xs"
          >
            <Check className="w-4 h-4" />
            <span>
              {selectedItems.length > 0
                ? `Impor ${selectedItems.length} Konten ke Content Queue (Draft)`
                : 'Tambahkan Info Produk ke Brand Brain'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
