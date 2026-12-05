import {
  Check,
  Copy,
  Edit3,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { requestCharacterDnaExtract } from '../lib/apiClient';
import type { BrandBrain, BrandCharacterAsset, OutputLanguage } from '../shared/marketingTypes';

interface BrandCharacterAssetsSectionProps {
  brand: BrandBrain;
  characters: BrandCharacterAsset[];
  language: OutputLanguage;
  disabled: boolean;
  onChangeCharacters: (next: BrandCharacterAsset[], autoPersist?: boolean) => void;
  onNotify: (message: string) => void;
}

const MAX_CHARACTERS = 8;
const MAX_UPLOAD_PHOTOS = 3;

async function compressImageFile(
  file: File,
  maxDimension: number,
  quality: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar rusak atau format tidak didukung.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas browser tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

async function createSquareThumbnail(file: File, size = 160, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membuat thumbnail.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gambar tidak valid untuk thumbnail.'));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, Math.round((img.width - side) / 2));
        // Bias slightly toward upper-center so faces are well-framed
        const sy = Math.max(0, Math.round((img.height - side) * 0.25));
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas browser tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function BrandCharacterAssetsSection({
  brand,
  characters,
  language,
  disabled,
  onChangeCharacters,
  onNotify,
}: BrandCharacterAssetsSectionProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [roleLabel, setRoleLabel] = useState('');
  const [referenceHint, setReferenceHint] = useState('');
  const [uploadPhotos, setUploadPhotos] = useState<string[]>([]);
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | undefined>(undefined);
  const [dnaPromptEn, setDnaPromptEn] = useState('');
  const [dnaSummaryId, setDnaSummaryId] = useState('');
  const [wardrobeSignature, setWardrobeSignature] = useState('');
  const [antiDriftRules, setAntiDriftRules] = useState('');
  const [flowIngredientTip, setFlowIngredientTip] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setRoleLabel('');
    setReferenceHint('');
    setUploadPhotos([]);
    setThumbnailDataUrl(undefined);
    setDnaPromptEn('');
    setDnaSummaryId('');
    setWardrobeSignature('');
    setAntiDriftRules('');
    setFlowIngredientTip('');
    setErrorMsg(null);
    setIsFormOpen(false);
  }

  function handleStartCreate() {
    resetForm();
    setIsFormOpen(true);
  }

  function handleStartEdit(char: BrandCharacterAsset) {
    setEditingId(char.id);
    setName(char.name);
    setRoleLabel(char.roleLabel || '');
    setReferenceHint(char.referenceHint || '');
    setUploadPhotos([]);
    setThumbnailDataUrl(char.thumbnailDataUrl);
    setDnaPromptEn(char.dnaPromptEn);
    setDnaSummaryId(char.dnaSummaryId);
    setWardrobeSignature(char.wardrobeSignature);
    setAntiDriftRules(char.antiDriftRules);
    setFlowIngredientTip(char.flowIngredientTip);
    setErrorMsg(null);
    setIsFormOpen(true);
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setErrorMsg(null);

    const remaining = MAX_UPLOAD_PHOTOS - uploadPhotos.length;
    const picked = files.slice(0, remaining);
    if (picked.length === 0) {
      setErrorMsg(`Maksimal ${MAX_UPLOAD_PHOTOS} foto referensi per ekstraksi.`);
      return;
    }

    try {
      const compressedList: string[] = [];
      let nextThumb = thumbnailDataUrl;
      for (const file of picked) {
        if (!file.type.startsWith('image/')) {
          throw new Error('Pilih file gambar berformat JPG, PNG, atau WebP.');
        }
        const compressed = await compressImageFile(file, 1024, 0.82);
        compressedList.push(compressed);
        if (!nextThumb) {
          const thumb = await createSquareThumbnail(file, 160, 0.72);
          if (thumb.length <= 58_000) {
            nextThumb = thumb;
          }
        }
      }
      setUploadPhotos((prev) => [...prev, ...compressedList].slice(0, MAX_UPLOAD_PHOTOS));
      setThumbnailDataUrl(nextThumb);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses foto karakter.');
    }
  }

  function handleRemoveUploadedPhoto(idx: number) {
    setUploadPhotos((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleExtractDna() {
    if (!name.trim()) {
      setErrorMsg('Isi Nama Karakter terlebih dahulu (mis. Obee — Founder).');
      return;
    }
    if (uploadPhotos.length === 0) {
      setErrorMsg('Unggah minimal 1 foto wajah karakter (maks. 3 foto dari sudut berbeda).');
      return;
    }
    setIsExtracting(true);
    setErrorMsg(null);
    try {
      const res = await requestCharacterDnaExtract({
        images: uploadPhotos,
        characterName: name.trim(),
        roleLabel: roleLabel.trim() || undefined,
        brand,
        language,
      });
      setDnaPromptEn(res.data.dnaPromptEn);
      setDnaSummaryId(res.data.dnaSummaryId);
      setWardrobeSignature(res.data.wardrobeSignature);
      setAntiDriftRules(res.data.antiDriftRules);
      setFlowIngredientTip(res.data.flowIngredientTip);
      onNotify(`Character DNA untuk "${name.trim()}" berhasil diekstrak! Cek hasil lalu klik Simpan Karakter.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal mengekstrak Character DNA. Silakan coba lagi.'
      );
    } finally {
      setIsExtracting(false);
    }
  }

  function handleSaveCharacter() {
    const cleanName = name.trim();
    const cleanDna = dnaPromptEn.trim();
    if (!cleanName) {
      setErrorMsg('Nama Karakter wajib diisi.');
      return;
    }
    if (!cleanDna) {
      setErrorMsg('Klik "Analisis Foto & Buat Character DNA" terlebih dahulu atau isi DNA Prompt (EN).');
      return;
    }
    const nowIso = new Date().toISOString();
    const record: BrandCharacterAsset = {
      id: editingId || `char_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName.slice(0, 80),
      roleLabel: roleLabel.trim().slice(0, 80),
      referenceHint: referenceHint.trim().slice(0, 160) || undefined,
      thumbnailDataUrl,
      dnaPromptEn: cleanDna.slice(0, 1200),
      dnaSummaryId: dnaSummaryId.trim().slice(0, 600),
      wardrobeSignature: wardrobeSignature.trim().slice(0, 320),
      antiDriftRules: antiDriftRules.trim().slice(0, 420),
      flowIngredientTip:
        flowIngredientTip.trim().slice(0, 360) ||
        'Lampirkan 1–2 foto referensi asli karakter ini di Google Flow (Ingredients to Video / Frames to Video) atau Gemini saat menjalankan prompt.',
      updatedAt: nowIso,
    };

    const next = editingId
      ? characters.map((c) => (c.id === editingId ? record : c))
      : [record, ...characters].slice(0, MAX_CHARACTERS);

    onChangeCharacters(next, true);
    onNotify(`Karakter "${record.name}" tersimpan dan siap dikunci di semua studio prompt!`);
    resetForm();
  }

  function handleDeleteCharacter(char: BrandCharacterAsset) {
    const next = characters.filter((c) => c.id !== char.id);
    onChangeCharacters(next, true);
    if (editingId === char.id) {
      resetForm();
    }
    onNotify(`Karakter "${char.name}" dihapus dari Brand Brain.`);
  }

  async function handleCopyDna(char: BrandCharacterAsset) {
    try {
      await navigator.clipboard.writeText(char.dnaPromptEn);
      setCopiedId(char.id);
      setTimeout(() => setCopiedId((prev) => (prev === char.id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <fieldset disabled={disabled} className={disabled ? 'opacity-75' : ''}>
      <div className="p-4 sm:p-5 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-xl space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <UserCheck className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#162A47]">
                Karakter / Talenta Tetap — Pengunci Wajah AI (Opsional)
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                Unggah 1–3 foto dirimu atau talent brand. Gemini akan mengekstrak{' '}
                <strong className="text-[#162A47]">Character DNA Lock</strong> ringan (foto asli tidak membebani database) agar subjek manusia konsisten setiap kali kamu membuat prompt Foto AI, B-Roll Flow, maupun Foto → Video Flow.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {characters.length} / {MAX_CHARACTERS} karakter
            </span>
            {!isFormOpen && (
              <button
                type="button"
                disabled={characters.length >= MAX_CHARACTERS}
                onClick={handleStartCreate}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-45 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Karakter</span>
              </button>
            )}
          </div>
        </div>

        {/* Saved Characters Grid */}
        {characters.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {characters.map((char) => (
              <div
                key={char.id}
                className="p-3.5 bg-white border border-[#E6DFD5] rounded-xl space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {char.thumbnailDataUrl ? (
                      <img
                        src={char.thumbnailDataUrl}
                        alt={char.name}
                        className="w-11 h-11 rounded-lg object-cover border border-[#E6DFD5] shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-[#EFE8DC] text-[#162A47] font-bold text-xs flex items-center justify-center shrink-0">
                        {char.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#162A47] truncate">{char.name}</p>
                      <p className="text-xs text-[#1A7A62] font-medium truncate">
                        {char.roleLabel || 'Karakter Utama Brand'}
                      </p>
                      {char.referenceHint && (
                        <p className="text-[11px] text-[#64748B] truncate">
                          Ref: {char.referenceHint}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyDna(char)}
                      title="Salin Character DNA (EN)"
                      className="inline-flex items-center gap-1 h-8 px-2 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE8DC] border border-[#E6DFD5] rounded-lg"
                    >
                      {copiedId === char.id ? (
                        <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span className="hidden sm:inline">
                        {copiedId === char.id ? 'Tersalin' : 'DNA'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(char)}
                      aria-label={`Edit karakter ${char.name}`}
                      className="p-2 text-[#64748B] hover:text-[#162A47] hover:bg-[#FAF6F0] rounded-lg"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCharacter(char)}
                      aria-label={`Hapus karakter ${char.name}`}
                      className="p-2 text-[#64748B] hover:text-[#DF5B42] hover:bg-[#FEF2F0] rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {char.dnaSummaryId && (
                  <p className="text-xs text-[#475569] leading-relaxed">{char.dnaSummaryId}</p>
                )}

                {char.wardrobeSignature && (
                  <p className="text-[11px] text-[#64748B] bg-[#FAF6F0] border border-[#EFE8DC] rounded-lg px-2.5 py-1.5">
                    <span className="font-semibold text-[#162A47]">Wardrobe:</span>{' '}
                    {char.wardrobeSignature}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Create / Edit Character Form */}
        {isFormOpen && (
          <div className="p-4 bg-white border border-[#D4CBBF] rounded-xl space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#EFE8DC]">
              <h4 className="text-sm font-bold text-[#162A47]">
                {editingId ? 'Edit Profil Karakter' : 'Ekstrak Karakter Baru dari Foto (1–3 Foto)'}
              </h4>
              <button
                type="button"
                onClick={resetForm}
                aria-label="Tutup form karakter"
                className="p-1.5 text-[#64748B] hover:text-[#162A47] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label htmlFor="char-name" className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Nama Karakter *
                </label>
                <input
                  id="char-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mis. Obee — Founder"
                  className="w-full h-10 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="char-role" className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Peran di Konten
                </label>
                <input
                  id="char-role"
                  type="text"
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  placeholder="Mis. Creative Director & Host"
                  className="w-full h-10 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="char-ref" className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Catatan Folder Foto Asli (Opsional)
                </label>
                <input
                  id="char-ref"
                  type="text"
                  value={referenceHint}
                  onChange={(e) => setReferenceHint(e.target.value)}
                  placeholder="Mis. Drive: 00_Karakter_Obee"
                  className="w-full h-10 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>
            </div>

            {/* Photo uploader (ephemeral analysis only) */}
            <div className="p-3.5 bg-[#FAF6F0] border border-dashed border-[#CBBFB0] rounded-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#162A47]">
                    Unggah 1–3 Foto Wajah Referensi (Tampak Depan &amp; 3/4 Samping)
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    Foto hanya dianalisis sementara oleh Gemini untuk menyusun DNA teks. Hanya avatar mini (~12 KB) yang disimpan di aplikasi.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadPhotos.length >= MAX_UPLOAD_PHOTOS || isExtracting}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F3ECE2] border border-[#DDD4C7] rounded-lg disabled:opacity-45"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#1A7A62]" />
                  <span>Pilih Foto ({uploadPhotos.length}/{MAX_UPLOAD_PHOTOS})</span>
                </button>
              </div>

              {uploadPhotos.length > 0 && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {uploadPhotos.map((src, idx) => (
                    <div key={idx} className="relative group">
                      <img
                        src={src}
                        alt={`Referensi ${idx + 1}`}
                        className="w-16 h-16 rounded-lg object-cover border border-[#DDD4C7]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveUploadedPhoto(idx)}
                        aria-label={`Hapus foto referensi ${idx + 1}`}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#162A47] text-white flex items-center justify-center hover:bg-[#DF5B42]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    disabled={isExtracting || !name.trim()}
                    onClick={handleExtractDna}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 text-xs font-bold text-white bg-[#E87D1E] hover:bg-[#CF6C14] rounded-lg disabled:opacity-50"
                  >
                    {isExtracting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Menganalisis Wajah...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Analisis Foto &amp; Buat Character DNA</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="px-3 py-2 text-xs font-medium text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
                {errorMsg}
              </div>
            )}

            {/* Editable extracted DNA fields */}
            <div className="space-y-3">
              <div>
                <label htmlFor="char-dna-en" className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Character DNA Prompt (English — otomatis disisipkan ke semua prompt Foto &amp; Video AI) *
                </label>
                <textarea
                  id="char-dna-en"
                  rows={3}
                  value={dnaPromptEn}
                  onChange={(e) => setDnaPromptEn(e.target.value)}
                  placeholder="Klik 'Analisis Foto & Buat Character DNA' di atas untuk mengisi otomatis, atau tulis/edit manual..."
                  className="w-full px-3 py-2 text-xs font-mono text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="char-summary-id" className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Ringkasan Ciri Karakter (Bahasa Indonesia)
                  </label>
                  <textarea
                    id="char-summary-id"
                    rows={2}
                    value={dnaSummaryId}
                    onChange={(e) => setDnaSummaryId(e.target.value)}
                    placeholder="Ringkasan mudah dibaca agar kamu bisa memverifikasi keakuratan ciri fisik..."
                    className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="char-wardrobe" className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Wardrobe Signature (Gaya Busana Khas — EN)
                  </label>
                  <textarea
                    id="char-wardrobe"
                    rows={2}
                    value={wardrobeSignature}
                    onChange={(e) => setWardrobeSignature(e.target.value)}
                    placeholder="Mis. minimalist espresso-brown overshirt over off-white crew tee..."
                    className="w-full px-3 py-2 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="char-antidrift" className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Aturan Anti-Drift Wajah (EN)
                  </label>
                  <input
                    id="char-antidrift"
                    type="text"
                    value={antiDriftRules}
                    onChange={(e) => setAntiDriftRules(e.target.value)}
                    placeholder="strictly preserve facial geometry, hairline, skin tone..."
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="char-flow-tip" className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Tips Lampiran Google Flow / Gemini (ID)
                  </label>
                  <input
                    id="char-flow-tip"
                    type="text"
                    value={flowIngredientTip}
                    onChange={(e) => setFlowIngredientTip(e.target.value)}
                    placeholder="Lampirkan foto referensi di mode Ingredients to Video Google Flow..."
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#EFE8DC]">
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[40px] px-4 text-xs font-semibold text-[#475569] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveCharacter}
                disabled={!name.trim() || !dnaPromptEn.trim()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 text-xs font-bold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-45"
              >
                <Check className="w-4 h-4" />
                <span>{editingId ? 'Simpan Perubahan Karakter' : 'Simpan Karakter ke Brand Brain'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </fieldset>
  );
}
