import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Loader2,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { requestBrandDocumentIngest } from '../lib/apiClient';
import {
  BRANDBOOK_MASTER_PROMPT,
  exportBrandbookPromptPdf,
} from '../shared/brandbookPromptTemplate';
import {
  getVisualFontOption,
  sanitizeHexColor,
  type BrandBrain,
  type BrandDocumentIngestResult,
  type BrandKnowledgeDocCategory,
  type BrandKnowledgeDocument,
  type BrandMode,
  type OutputLanguage,
  type VisualFontStyle,
  type VisualLayoutStyle,
} from '../shared/marketingTypes';

export type DocumentIngestApplyMode = 'merge' | 'knowledge-only' | 'new-brand';

function categoryLabel(category: BrandKnowledgeDocCategory): string {
  if (category === 'brandbook') return 'Brandbook Visual';
  if (category === 'company-profile') return 'Company Profile';
  if (category === 'product-catalog') return 'Katalog Produk';
  return 'Dokumen Brand';
}

function fontLabel(style: VisualFontStyle): string {
  return getVisualFontOption(style).shortLabel;
}

function layoutLabel(style: VisualLayoutStyle): string {
  if (style === 'minimal-frame') return 'Minimal Frame';
  if (style === 'bold-split') return 'Bold Split';
  return 'Editorial Card';
}

function readPdfFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const isPdfMime = file.type === 'application/pdf';
    const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      reject(new Error('Format file harus PDF (.pdf).'));
      return;
    }
    if (file.size === 0) {
      reject(new Error('File PDF kosong. Pilih dokumen PDF yang valid.'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Ukuran PDF maksimal 10 MB. Kompres dokumen PDF Anda lalu coba lagi.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file PDF dari perangkat Anda.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Gagal memproses data PDF.'));
        return;
      }
      const rawResult = reader.result;
      // Ensure standard data:application/pdf;base64 prefix even if browser omits mime on some OS
      if (rawResult.startsWith('data:application/pdf')) {
        resolve(rawResult);
      } else {
        const base64Idx = rawResult.indexOf(';base64,');
        if (base64Idx === -1) {
          reject(new Error('Format pembacaan PDF tidak valid.'));
          return;
        }
        resolve(`data:application/pdf${rawResult.slice(base64Idx)}`);
      }
    };
    reader.readAsDataURL(file);
  });
}

interface BrandDocumentIngestPanelProps {
  activeBrand: BrandBrain;
  brandMode: BrandMode;
  defaultLanguage: OutputLanguage;
  currentDocsCount: number;
  onApplyResult: (
    result: BrandDocumentIngestResult,
    fileName: string,
    mode: DocumentIngestApplyMode
  ) => void;
  onApplyVisualIdentity: (
    visual: NonNullable<BrandDocumentIngestResult['extractedVisualIdentity']>
  ) => void;
  onJumpToKnowledgeBase: () => void;
}

export function BrandDocumentIngestPanel({
  activeBrand,
  brandMode,
  defaultLanguage,
  currentDocsCount,
  onApplyResult,
  onApplyVisualIdentity,
  onJumpToKnowledgeBase,
}: BrandDocumentIngestPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [inputMode, setInputMode] = useState<'pdf' | 'text'>('pdf');
  const [selectedPdfName, setSelectedPdfName] = useState('');
  const [selectedPdfSizeBytes, setSelectedPdfSizeBytes] = useState(0);
  const [selectedPdfDataUrl, setSelectedPdfDataUrl] = useState<string | null>(null);
  const [manualTextTitle, setManualTextTitle] = useState('');
  const [manualDocText, setManualDocText] = useState('');
  const [categoryHint, setCategoryHint] = useState<BrandKnowledgeDocCategory | 'auto'>('auto');
  const [applyMode, setApplyMode] = useState<DocumentIngestApplyMode>('merge');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [isDownloadingPromptPdf, setIsDownloadingPromptPdf] = useState(false);
  const [lastResult, setLastResult] = useState<{
    result: BrandDocumentIngestResult;
    fileName: string;
    mode: DocumentIngestApplyMode;
    visualApplied: boolean;
  } | null>(null);

  async function handleCopyBrandbookPrompt() {
    try {
      await navigator.clipboard.writeText(BRANDBOOK_MASTER_PROMPT);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 2200);
    } catch {
      setShowPromptPreview(true);
    }
  }

  async function handleDownloadBrandbookPromptPdf() {
    if (isDownloadingPromptPdf) return;
    setIsDownloadingPromptPdf(true);
    try {
      await exportBrandbookPromptPdf();
    } catch (err) {
      setExtractError(
        err instanceof Error ? err.message : 'Gagal membuat file PDF Prompt Master Brandbook.'
      );
    } finally {
      setIsDownloadingPromptPdf(false);
    }
  }

  const pdfSizeMb = selectedPdfSizeBytes / (1024 * 1024);
  const isLargeForVercel = inputMode === 'pdf' && selectedPdfSizeBytes > 3 * 1024 * 1024;
  const canRun =
    !isExtracting &&
    (inputMode === 'pdf' ? Boolean(selectedPdfDataUrl) : manualDocText.trim().length >= 40);

  async function handlePdfFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setExtractError(null);
    try {
      const dataUrl = await readPdfFileAsDataUrl(file);
      setSelectedPdfName(file.name);
      setSelectedPdfSizeBytes(file.size);
      setSelectedPdfDataUrl(dataUrl);
    } catch (err) {
      setSelectedPdfName('');
      setSelectedPdfSizeBytes(0);
      setSelectedPdfDataUrl(null);
      setExtractError(err instanceof Error ? err.message : 'Gagal membaca file PDF.');
    }
  }

  function handleClearPdf() {
    setSelectedPdfName('');
    setSelectedPdfSizeBytes(0);
    setSelectedPdfDataUrl(null);
    setExtractError(null);
  }

  async function handleExtractDocument() {
    if (!canRun) return;
    if (applyMode !== 'new-brand' && currentDocsCount >= 10) {
      setExtractError(
        'Perpustakaan Pengetahuan Brand sudah mencapai batas 10 dokumen. Hapus dokumen lama di Bagian 06 terlebih dahulu atau pilih mode "Buat Profil Brand Baru".'
      );
      return;
    }

    setIsExtracting(true);
    setExtractError(null);
    const effectiveFileName =
      inputMode === 'pdf'
        ? selectedPdfName || 'dokumen-brand.pdf'
        : manualTextTitle.trim() || 'Company Profile (Teks).txt';

    try {
      const response = await requestBrandDocumentIngest({
        pdfDataUrl: inputMode === 'pdf' ? selectedPdfDataUrl ?? undefined : undefined,
        documentText: inputMode === 'text' ? manualDocText.trim() : undefined,
        fileName: effectiveFileName,
        categoryHint,
        existingBrand: applyMode === 'new-brand' ? undefined : activeBrand,
        brandMode,
        language: defaultLanguage,
      });

      onApplyResult(response.data, effectiveFileName, applyMode);
      setLastResult({
        result: response.data,
        fileName: effectiveFileName,
        mode: applyMode,
        visualApplied: applyMode === 'new-brand' && Boolean(response.data.extractedVisualIdentity),
      });

      if (inputMode === 'pdf') {
        handleClearPdf();
      } else {
        setManualDocText('');
        setManualTextTitle('');
      }
    } catch (err) {
      setExtractError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca dokumen PDF. Pastikan file tidak terenkripsi password.'
      );
    } finally {
      setIsExtracting(false);
    }
  }

  return (
    <div className="p-6 bg-[#FFFDF9] border-b border-[#E6DFD5] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FFF6EE] border border-[#F2D3B4] flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 text-[#E87D1E]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#162A47]">
              Impor PDF Company Profile / Brandbook Klien
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5 max-w-2xl leading-relaxed">
              Unggah dokumen PDF Brandbook, Company Profile, atau Katalog Produk. AI akan membaca
              seluruh halaman — termasuk Brand Story, Tagline, Nilai Brand, Varian Produk, Panduan
              Fotografi, hingga kode warna HEX — lalu menyimpannya ke{' '}
              <strong className="text-[#162A47]">Brand Knowledge Base</strong> agar otomatis
              diwarisi semua agen.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center p-1 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg shrink-0">
          <button
            type="button"
            disabled={isExtracting}
            onClick={() => {
              setInputMode('pdf');
              setExtractError(null);
            }}
            className={`px-3 h-7 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              inputMode === 'pdf'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            Unggah PDF
          </button>
          <button
            type="button"
            disabled={isExtracting}
            onClick={() => {
              setInputMode('text');
              setExtractError(null);
            }}
            className={`px-3 h-7 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              inputMode === 'text'
                ? 'bg-[#162A47] text-white'
                : 'text-[#475569] hover:text-[#162A47]'
            }`}
          >
            Tempel Teks
          </button>
        </div>
      </div>

      {/* Helper Bar: Master Prompt for clients who don't have a Brandbook PDF yet */}
      <div className="p-3.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <span className="font-bold text-[#162A47]">
                Belum punya file PDF Brandbook / Company Profile?
              </span>{' '}
              <span className="text-[#475569]">
                Salin Prompt Master ini ke Gemini, ChatGPT, Claude, atau Meta AI → jawab 10
                pertanyaan → Save as PDF → unggah di bawah agar seluruh kolom Brand Brain terisi
                otomatis.
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyBrandbookPrompt()}
              className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                promptCopied
                  ? 'bg-[#1A7A62] text-white'
                  : 'bg-[#162A47] hover:bg-[#1E385D] text-white'
              }`}
            >
              {promptCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Prompt Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Prompt Brandbook</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isDownloadingPromptPdf}
              onClick={() => void handleDownloadBrandbookPromptPdf()}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#1A7A62] bg-white hover:bg-[#E6F4F0] border border-[#1A7A62]/40 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {isDownloadingPromptPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Unduh PDF Prompt</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPromptPreview((prev) => !prev)}
              className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#475569] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>{showPromptPreview ? 'Tutup' : 'Lihat'}</span>
              {showPromptPreview ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {showPromptPreview && (
          <div className="pt-2 border-t border-[#E6DFD5]">
            <pre className="max-h-64 overflow-y-auto p-3.5 bg-white border border-[#DDD4C7] rounded-lg text-[11px] font-mono text-[#1E293B] whitespace-pre-wrap leading-relaxed select-all">
              {BRANDBOOK_MASTER_PROMPT}
            </pre>
          </div>
        )}
      </div>

      {/* File / Text Input Area */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
        {inputMode === 'pdf' ? (
          <div className="md:col-span-6">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handlePdfFileChange}
              className="sr-only"
              id="brand-pdf-upload-input"
              disabled={isExtracting}
            />
            {selectedPdfDataUrl ? (
              <div className="flex items-center justify-between gap-3 h-11 px-3.5 bg-[#FAF6F0] border border-[#1A7A62]/60 rounded-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-[#1A7A62] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#162A47] truncate">
                      {selectedPdfName}
                    </p>
                    <p className="font-mono text-[10px] text-[#64748B] tabular-nums">
                      {pdfSizeMb < 0.1
                        ? `${Math.max(1, Math.round(selectedPdfSizeBytes / 1024))} KB`
                        : `${pdfSizeMb.toFixed(2)} MB`}{' '}
                      · Siap diekstrak
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isExtracting}
                  onClick={handleClearPdf}
                  aria-label="Hapus file PDF terpilih"
                  className="p-1 text-[#64748B] hover:text-[#DF5B42] rounded transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isExtracting}
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-11 px-3.5 flex items-center justify-center gap-2 text-xs font-semibold text-[#162A47] bg-[#FAF6F0]/70 hover:bg-[#FAF6F0] border border-dashed border-[#C7BCAE] hover:border-[#E87D1E] rounded-lg transition-colors"
              >
                <Upload className="w-4 h-4 text-[#E87D1E] shrink-0" />
                <span className="truncate">
                  Pilih file .PDF (Brandbook, Company Profile, Katalog — maks. 10 MB)
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="md:col-span-6 space-y-2">
            <input
              type="text"
              disabled={isExtracting}
              value={manualTextTitle}
              onChange={(e) => setManualTextTitle(e.target.value)}
              placeholder="Judul dokumen (contoh: Company Profile PT Nusantara 2026)"
              className="w-full h-9 px-3 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#E87D1E] focus:outline-none"
            />
            <textarea
              rows={4}
              disabled={isExtracting}
              value={manualDocText}
              onChange={(e) => setManualDocText(e.target.value)}
              placeholder="Tempel teks Company Profile, Brand Story, visi/misi, daftar produk, nilai brand, atau panduan komunikasi klien Anda di sini (minimal 40 karakter)..."
              className="w-full px-3 py-2 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#E87D1E] focus:outline-none leading-relaxed"
            />
          </div>
        )}

        <div className="md:col-span-3">
          <label htmlFor="pdf-category-hint" className="sr-only">
            Jenis Dokumen
          </label>
          <select
            id="pdf-category-hint"
            disabled={isExtracting}
            value={categoryHint}
            onChange={(e) =>
              setCategoryHint(e.target.value as BrandKnowledgeDocCategory | 'auto')
            }
            className="w-full h-11 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#E87D1E] focus:outline-none"
          >
            <option value="auto">Jenis: Auto-Deteksi AI</option>
            <option value="brandbook">Brandbook &amp; Identitas Visual</option>
            <option value="company-profile">Company Profile</option>
            <option value="product-catalog">Katalog Produk / Layanan</option>
            <option value="other">Dokumen Referensi Lain</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <button
            type="button"
            disabled={!canRun}
            onClick={handleExtractDocument}
            className="w-full inline-flex items-center justify-center gap-1.5 h-11 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            {isExtracting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Membaca PDF...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Ekstrak ke Brand Brain</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isLargeForVercel && (
        <div className="px-3.5 py-2.5 bg-[#FFF8F1] border border-[#E87D1E]/50 rounded-lg text-xs text-[#162A47] leading-relaxed">
          <strong className="text-[#D26D14]">Catatan ukuran file ({pdfSizeMb.toFixed(1)} MB):</strong>{' '}
          Server lokal mendukung hingga 10 MB, namun pada deployment cloud/Vercel batas request
          adalah 4,5 MB (~3,2 MB PDF). Jika upload gagal, kompres PDF ke bawah 3 MB atau gunakan tab{' '}
          <strong>Tempel Teks</strong>.
        </div>
      )}

      {/* Apply Mode Selection */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 text-xs text-[#475569]">
        <span className="font-semibold text-[#162A47]">Cara menerapkan hasil:</span>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="radio"
            name="doc-ingest-apply-mode"
            checked={applyMode === 'merge'}
            onChange={() => setApplyMode('merge')}
            disabled={isExtracting}
            className="accent-[#E87D1E]"
          />
          <span>
            <strong className="text-[#162A47]">Lengkapi &amp; Gabung</strong> ke {activeBrand.brandName}{' '}
            (Rekomendasi)
          </span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="radio"
            name="doc-ingest-apply-mode"
            checked={applyMode === 'knowledge-only'}
            onChange={() => setApplyMode('knowledge-only')}
            disabled={isExtracting}
            className="accent-[#E87D1E]"
          />
          <span>Simpan ke Knowledge Base saja</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="radio"
            name="doc-ingest-apply-mode"
            checked={applyMode === 'new-brand'}
            onChange={() => setApplyMode('new-brand')}
            disabled={isExtracting}
            className="accent-[#E87D1E]"
          />
          <span>Buat profil brand baru dari PDF</span>
        </label>
      </div>

      {extractError && (
        <p className="text-xs font-medium text-[#DF5B42]" role="alert">
          {extractError}
        </p>
      )}

      {/* Extraction Result Banner */}
      {lastResult && (
        <div className="p-4 bg-[#FAF6F0] border border-[#1A7A62]/50 rounded-xl space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#1A7A62]">
                Dokumen berhasil diekstrak &amp; disimpan: {lastResult.result.docTitle}
              </p>
              <p className="text-xs text-[#334155] mt-1 leading-relaxed">
                {lastResult.result.extractionNotes}
              </p>
            </div>
            <button
              type="button"
              onClick={onJumpToKnowledgeBase}
              className="text-xs font-semibold text-[#162A47] hover:text-[#1A7A62] underline whitespace-nowrap shrink-0"
            >
              Lihat di Bagian 06
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#475569] tabular-nums">
            <span>Kategori: {categoryLabel(lastResult.result.category)}</span>
            <span>·</span>
            <span>{lastResult.result.taglines.length} Tagline</span>
            <span>·</span>
            <span>{lastResult.result.brandValues.length} Nilai Brand</span>
            <span>·</span>
            <span>{lastResult.result.keyProductsOrServices.length} Produk/Varian</span>
            <span>·</span>
            <span>{lastResult.result.keyFactsAndProofPoints.length} Fakta &amp; Bukti</span>
          </div>

          {lastResult.result.extractedVisualIdentity && (
            <div className="pt-2.5 border-t border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#162A47]">
                  <Palette className="w-3.5 h-3.5 text-[#E87D1E]" />
                  <span>Palet Identitas Visual Terdeteksi di PDF:</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: 'Utama', hex: lastResult.result.extractedVisualIdentity.primaryColor },
                    { label: 'Sekunder', hex: lastResult.result.extractedVisualIdentity.secondaryColor },
                    { label: 'Aksen', hex: lastResult.result.extractedVisualIdentity.accentColor },
                    { label: 'Teks', hex: lastResult.result.extractedVisualIdentity.textColor },
                  ].map((swatch) => {
                    const cleanHex = sanitizeHexColor(swatch.hex, '#162A47');
                    return (
                      <span
                        key={swatch.label}
                        title={`${swatch.label}: ${cleanHex}`}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-[#DDD4C7] rounded font-mono text-[10px] text-[#162A47]"
                      >
                        <span
                          className="w-3 h-3 rounded-xs border border-black/15 shrink-0"
                          style={{ backgroundColor: cleanHex }}
                        />
                        {cleanHex}
                      </span>
                    );
                  })}
                </div>
                <span className="font-mono text-[11px] text-[#64748B]">
                  {fontLabel(lastResult.result.extractedVisualIdentity.fontStyle)} ·{' '}
                  {layoutLabel(lastResult.result.extractedVisualIdentity.layoutStyle)}
                </span>
              </div>

              {lastResult.visualApplied ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A7A62] whitespace-nowrap shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  <span>Identitas Visual Diterapkan</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!lastResult.result.extractedVisualIdentity) return;
                    onApplyVisualIdentity(lastResult.result.extractedVisualIdentity);
                    setLastResult((prev) => (prev ? { ...prev, visualApplied: true } : null));
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Terapkan Identitas Visual dari PDF</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface BrandKnowledgeBaseSectionProps {
  docs: BrandKnowledgeDocument[];
  isLocked: boolean;
  onAddManualDoc: (doc: BrandKnowledgeDocument) => void;
  onRemoveDoc: (id: string) => void;
}

export function BrandKnowledgeBaseSection({
  docs,
  isLocked,
  onAddManualDoc,
  onRemoveDoc,
}: BrandKnowledgeBaseSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(docs[0]?.id ?? null);
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualCategory, setManualCategory] =
    useState<BrandKnowledgeDocCategory>('company-profile');
  const [manualStory, setManualStory] = useState('');
  const [manualValuesText, setManualValuesText] = useState('');
  const [manualTaglinesText, setManualTaglinesText] = useState('');
  const [manualVisualGuide, setManualVisualGuide] = useState('');

  function handleSaveManualNote() {
    const cleanTitle = manualTitle.trim();
    const cleanStory = manualStory.trim();
    if (!cleanTitle || !cleanStory) return;

    const newDoc: BrandKnowledgeDocument = {
      id: `kdoc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fileName: 'catatan-manual',
      docTitle: cleanTitle.slice(0, 140),
      category: manualCategory,
      uploadedAt: new Date().toISOString(),
      brandStoryAndOverview: cleanStory.slice(0, 1600),
      brandValues: manualValuesText
        .split('\n')
        .map((v) => v.trim())
        .filter(Boolean)
        .slice(0, 10),
      taglines: manualTaglinesText
        .split('\n')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8),
      keyProductsOrServices: [],
      visualAndPhotoGuidelines: manualVisualGuide.trim().slice(0, 1200),
      keyFactsAndProofPoints: [],
    };

    onAddManualDoc(newDoc);
    setExpandedId(newDoc.id);
    setManualTitle('');
    setManualStory('');
    setManualValuesText('');
    setManualTaglinesText('');
    setManualVisualGuide('');
    setShowManualForm(false);
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#162A47] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#1A7A62]" />
            <span>06. Perpustakaan Pengetahuan Brand (Brand Knowledge Base)</span>
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5 max-w-2xl leading-relaxed">
            Ringkasan Company Profile, Brandbook Visual, dan Katalog Produk yang tersimpan di sini
            otomatis dibaca oleh <strong>semua agen AI</strong> (Orchestrator, Researcher,
            Copywriter, Ads, SEO, hingga Kalender Konten) setiap kali membuat strategi atau konten.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono text-xs text-[#64748B] tabular-nums">
            {docs.length} / 10 dokumen
          </span>
          {!isLocked && docs.length < 10 && (
            <button
              type="button"
              onClick={() => setShowManualForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showManualForm ? 'Tutup Form Manual' : 'Tambah Catatan Manual'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional Quick Manual Knowledge Entry */}
      {!isLocked && showManualForm && (
        <div className="p-4 bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label
                htmlFor="manual-kdoc-title"
                className="block text-xs font-semibold text-[#162A47] mb-1"
              >
                Judul Dokumen / Catatan Pengetahuan
              </label>
              <input
                id="manual-kdoc-title"
                type="text"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Contoh: Visi Misi & Nilai Inti Klien 2026"
                className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="manual-kdoc-cat"
                className="block text-xs font-semibold text-[#162A47] mb-1"
              >
                Kategori
              </label>
              <select
                id="manual-kdoc-cat"
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value as BrandKnowledgeDocCategory)}
                className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              >
                <option value="company-profile">Company Profile</option>
                <option value="brandbook">Brandbook Visual</option>
                <option value="product-catalog">Katalog Produk</option>
                <option value="other">Dokumen Brand</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="manual-kdoc-story"
              className="block text-xs font-semibold text-[#162A47] mb-1"
            >
              Ringkasan Brand Story, Visi/Misi, atau Fakta Penting
            </label>
            <textarea
              id="manual-kdoc-story"
              rows={3}
              value={manualStory}
              onChange={(e) => setManualStory(e.target.value)}
              placeholder="Ceritakan gambaran umum perusahaan, sejarah singkat, keunggulan bahan/layanan, atau janji utama brand..."
              className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="manual-kdoc-values"
                className="block text-xs font-semibold text-[#162A47] mb-1"
              >
                Nilai &amp; Karakter Brand (1 per baris, opsional)
              </label>
              <textarea
                id="manual-kdoc-values"
                rows={2}
                value={manualValuesText}
                onChange={(e) => setManualValuesText(e.target.value)}
                placeholder={'Playful & Energetic\n100% Bahan Alami'}
                className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="manual-kdoc-taglines"
                className="block text-xs font-semibold text-[#162A47] mb-1"
              >
                Tagline / Slogan Resmi (1 per baris, opsional)
              </label>
              <textarea
                id="manual-kdoc-taglines"
                rows={2}
                value={manualTaglinesText}
                onChange={(e) => setManualTaglinesText(e.target.value)}
                placeholder={'Renyahnya Bikin Happy\nCamilan Sehat Setiap Hari'}
                className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="manual-kdoc-visual"
              className="block text-xs font-semibold text-[#162A47] mb-1"
            >
              Panduan Visual / Fotografi / Aturan Logo (Opsional)
            </label>
            <input
              id="manual-kdoc-visual"
              type="text"
              value={manualVisualGuide}
              onChange={(e) => setManualVisualGuide(e.target.value)}
              placeholder="Contoh: Pencahayaan cerah alami, hindari background gelap, logo selalu di sudut bersih tanpa distorsi"
              className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="h-8 px-3 text-xs font-semibold text-[#475569] hover:text-[#162A47] whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!manualTitle.trim() || !manualStory.trim()}
              onClick={handleSaveManualNote}
              className="h-8 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              Tambahkan ke Perpustakaan
            </button>
          </div>
        </div>
      )}

      {/* Saved Knowledge Documents List */}
      {docs.length === 0 ? (
        <div className="p-5 bg-[#FAF6F0]/60 border border-dashed border-[#DDD4C7] rounded-xl text-center space-y-1.5">
          <p className="text-xs font-semibold text-[#162A47]">
            Belum ada dokumen Company Profile atau Brandbook tersimpan untuk brand ini.
          </p>
          <p className="text-xs text-[#64748B] max-w-lg mx-auto leading-relaxed">
            Unggah file PDF klien melalui panel <strong>Impor PDF Company Profile / Brandbook</strong>{' '}
            di atas agar semua agen AI memahami cerita brand, nilai inti, tagline, dan panduan
            visual klien secara mendalam.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => {
            const isExpanded = expandedId === doc.id;
            return (
              <div
                key={doc.id}
                className="border border-[#E6DFD5] rounded-xl bg-[#FAF6F0]/40 overflow-hidden"
              >
                <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-white">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : doc.id)}
                    className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                  >
                    <FileText className="w-4 h-4 text-[#1A7A62] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#162A47] truncate">
                          {doc.docTitle}
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-[#1A7A62] uppercase tracking-wide">
                          [{categoryLabel(doc.category)}]
                        </span>
                      </div>
                      <p className="font-mono text-[10px] text-[#64748B] mt-0.5 truncate">
                        {doc.fileName} · Ditambahkan{' '}
                        {new Date(doc.uploadedAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : doc.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] hover:text-[#162A47] whitespace-nowrap"
                    >
                      <span>{isExpanded ? 'Tutup' : 'Detail'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {!isLocked && (
                      <button
                        type="button"
                        onClick={() => onRemoveDoc(doc.id)}
                        aria-label={`Hapus dokumen ${doc.docTitle}`}
                        className="p-1.5 text-[#64748B] hover:text-[#DF5B42] rounded-md transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 py-3.5 border-t border-[#E6DFD5] space-y-3 text-xs text-[#334155]">
                    {doc.brandStoryAndOverview && (
                      <div>
                        <p className="font-semibold text-[#162A47] mb-1">
                          Brand Story &amp; Gambaran Umum
                        </p>
                        <p className="leading-relaxed whitespace-pre-line">
                          {doc.brandStoryAndOverview}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {doc.taglines.length > 0 && (
                        <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg">
                          <p className="font-semibold text-[#162A47] mb-1.5">
                            Tagline &amp; Slogan Resmi
                          </p>
                          <ul className="space-y-1 list-disc pl-4">
                            {doc.taglines.map((t, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {t}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {doc.brandValues.length > 0 && (
                        <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg">
                          <p className="font-semibold text-[#162A47] mb-1.5">
                            Nilai &amp; Karakter Brand
                          </p>
                          <ul className="space-y-1 list-disc pl-4">
                            {doc.brandValues.map((v, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {v}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {doc.keyProductsOrServices.length > 0 && (
                        <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg">
                          <p className="font-semibold text-[#162A47] mb-1.5">
                            Produk, Varian &amp; Layanan Utama
                          </p>
                          <ul className="space-y-1 list-disc pl-4">
                            {doc.keyProductsOrServices.map((p, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {p}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {doc.keyFactsAndProofPoints.length > 0 && (
                        <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg">
                          <p className="font-semibold text-[#162A47] mb-1.5">
                            Fakta &amp; Bukti Kredibilitas
                          </p>
                          <ul className="space-y-1 list-disc pl-4">
                            {doc.keyFactsAndProofPoints.map((f, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {f}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {doc.visualAndPhotoGuidelines && (
                      <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg">
                        <p className="font-semibold text-[#162A47] mb-1">
                          Panduan Visual, Fotografi &amp; Aturan Logo
                        </p>
                        <p className="leading-relaxed whitespace-pre-line">
                          {doc.visualAndPhotoGuidelines}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
