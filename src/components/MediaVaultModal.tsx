import {
  Camera,
  FolderOpen,
  Layers,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  deleteMediaVaultAsset,
  listMediaVaultAssets,
  MEDIA_VAULT_CATEGORIES,
  processPhotoFileForVault,
  saveMediaVaultAssets,
  type MediaVaultAsset,
  type MediaVaultCategory,
} from '../lib/mediaVault';

interface MediaVaultModalProps {
  brandName: string;
  targetLabel: string;
  carouselSlideCount?: number;
  onSelectPhoto: (asset: MediaVaultAsset) => void;
  onFillCarouselSlides?: (assets: MediaVaultAsset[]) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

export function MediaVaultModal({
  brandName,
  targetLabel,
  carouselSlideCount,
  onSelectPhoto,
  onFillCarouselSlides,
  onNotify,
  onClose,
}: MediaVaultModalProps) {
  const [assets, setAssets] = useState<MediaVaultAsset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<MediaVaultCategory>('Mengajar');
  const [filterCategory, setFilterCategory] = useState<'Semua' | MediaVaultCategory>('Semua');
  const [brandScope, setBrandScope] = useState<'all' | 'brand'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listMediaVaultAssets().then((list) => {
      if (active) {
        setAssets(list);
        setIsLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const scopedAssets = useMemo(() => {
    if (brandScope === 'brand') {
      return assets.filter((a) => a.brandName.toLowerCase() === brandName.toLowerCase());
    }
    return assets;
  }, [assets, brandScope, brandName]);

  const filteredAssets = useMemo(() => {
    if (filterCategory === 'Semua') return scopedAssets;
    return scopedAssets.filter((a) => a.category === filterCategory);
  }, [scopedAssets, filterCategory]);

  async function handleUploadFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 20);
    e.target.value = '';
    if (files.length === 0) return;

    setIsUploading(true);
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
          created.push(item);
        } catch {
          failedNames.push(file.name);
        }
      }

      if (created.length > 0) {
        await saveMediaVaultAssets(created);
        setAssets((prev) => [...created, ...prev]);
        setFilterCategory(uploadCategory);
        onNotify(
          `${created.length} foto disimpan permanen ke Pustaka Foto (${uploadCategory}).`
        );
      }
      if (failedNames.length > 0) {
        setError(
          `Beberapa file dilewati karena format/ukuran tidak didukung: ${failedNames.join(', ')}`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan foto ke Pustaka Foto browser.'
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete(asset: MediaVaultAsset) {
    try {
      await deleteMediaVaultAsset(asset.id);
      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
      onNotify(`Foto "${asset.label}" dihapus dari Pustaka Foto.`);
    } catch {
      setError('Gagal menghapus foto dari Pustaka Foto.');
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
        <div className="bg-[#162A47] px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#5EEAD4]">
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Pustaka Foto Aset Lokal (IndexedDB · Siap Pakai Ulang)</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
              Pilih Foto untuk {targetLabel}
            </h2>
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
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Menyimpan Foto...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>+ Tambah Foto ke Pustaka (Bisa Banyak)</span>
                </>
              )}
              <input
                type="file"
                multiple
                disabled={isUploading}
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadFiles}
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
                  ? scopedAssets.length
                  : scopedAssets.filter((a) => a.category === cat).length;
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

          {onFillCarouselSlides && carouselSlideCount && filteredAssets.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onFillCarouselSlides(filteredAssets.slice(0, carouselSlideCount));
                onClose();
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-[#5EEAD4]" />
              <span>
                Isi Otomatis Slide 1–{Math.min(carouselSlideCount, filteredAssets.length)} dari Filter Ini
              </span>
            </button>
          )}
        </div>

        {error && (
          <div className="px-5 py-2 bg-[#FEF2F0] border-b border-[#DF5B42]/30 text-xs font-medium text-[#DF5B42]">
            {error}
          </div>
        )}

        {/* Photo Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {isLoading ? (
            <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#64748B]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memuat Pustaka Foto...</span>
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="py-14 text-center space-y-2 max-w-md mx-auto">
              <Camera className="w-8 h-8 text-[#94A3B8] mx-auto" />
              <h3 className="text-sm font-bold text-[#162A47]">
                {assets.length === 0
                  ? 'Pustaka Foto Masih Kosong'
                  : `Belum Ada Foto di Kategori "${filterCategory}"`}
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Unggah koleksi foto kegiatan mengajar, produksi foto/video, dan behind-the-scenes sekali saja di atas. Semua foto tersimpan rapi di perangkat ini untuk dipakai ulang 1 klik kapan saja.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {filteredAssets.map((asset) => (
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
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    <div className="p-2.5 space-y-0.5">
                      <div className="text-[11px] font-bold text-[#1A7A62] truncate">
                        {asset.category}
                      </div>
                      <div className="text-xs font-semibold text-[#162A47] truncate">
                        {asset.label}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(asset)}
                    title="Hapus dari Pustaka"
                    aria-label={`Hapus ${asset.label}`}
                    className="absolute top-2 right-2 w-7 h-7 inline-flex items-center justify-center rounded-md bg-[#0B1424]/75 hover:bg-[#DF5B42] text-white transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
