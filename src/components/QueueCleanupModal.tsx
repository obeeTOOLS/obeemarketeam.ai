import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  LALU_MAHENDRA_STARTER_QUEUE_IDS,
  LALU_MAHENDRA_STORY_HIGHLIGHTS_ID,
} from '../lib/laluMahendraStarterKit';
import type { BrandBrain, ContentQueueItem, QueueStatus } from '../shared/marketingTypes';

interface QueueCleanupModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: ContentQueueItem[];
  activeBrand: BrandBrain;
  brands: BrandBrain[];
  onBulkDelete: (ids: string[]) => void;
  onBulkUpdateStatus: (items: ContentQueueItem[], nextStatus: QueueStatus) => void;
  onNotify: (msg: string) => void;
}

const STATUS_BADGE_CLASS: Record<QueueStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-300',
  'In Production': 'bg-amber-50 text-amber-800 border-amber-300',
  Approved: 'bg-sky-50 text-sky-800 border-sky-300',
  Scheduled: 'bg-indigo-50 text-indigo-800 border-indigo-300',
  Published: 'bg-emerald-50 text-emerald-800 border-emerald-300',
};

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const LALU_PHASE1_ID_SET = new Set<string>(LALU_MAHENDRA_STARTER_QUEUE_IDS);
const LALU_ALREADY_LIVE_IDS = new Set<string>([
  LALU_MAHENDRA_STORY_HIGHLIGHTS_ID,
  LALU_MAHENDRA_STARTER_QUEUE_IDS[4], // #4 Carousel Operator vs Practitioner
]);

function normalizeTitleKey(item: ContentQueueItem): string {
  const brand = (item.brandName || '').trim().toLowerCase();
  const title = (item.title || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  return `${brand}::${title}`;
}

function hasVisualAsset(item: ContentQueueItem): boolean {
  if (item.imageUrl) return true;
  if (item.visualDraft?.single?.bgPhotoUrl) return true;
  if ((item.visualDraft?.carousel?.slides ?? []).some((s) => Boolean(s.photoDataUrl))) {
    return true;
  }
  return false;
}

function formatShortDate(iso?: string): string {
  if (!iso) return 'Tanpa tanggal';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Tanpa tanggal';
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function QueueCleanupModal({
  isOpen,
  onClose,
  items,
  activeBrand,
  brands,
  onBulkDelete,
  onBulkUpdateStatus,
  onNotify,
}: QueueCleanupModalProps) {
  const [brandScope, setBrandScope] = useState<string>(activeBrand.brandName);
  const [statusScope, setStatusScope] = useState<QueueStatus | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const hasActiveBrandItems = items.some(
      (it) => it.brandName.trim().toLowerCase() === activeBrand.brandName.trim().toLowerCase()
    );
    setBrandScope(hasActiveBrandItems ? activeBrand.brandName : 'All');
    setStatusScope('All');
    setSearchTerm('');
    setSelectedIds([]);
    setConfirmDeleteStep(false);
  }, [isOpen, activeBrand.brandName]);

  // Keep selectedIds pruned if items change after delete/update
  useEffect(() => {
    const validIds = new Set(items.map((it) => it.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [items]);

  const brandOptions = useMemo(() => {
    const seen = new Map<string, { label: string; count: number }>();
    for (const b of brands) {
      const key = b.brandName.trim();
      if (!key) continue;
      if (!seen.has(key.toLowerCase())) {
        seen.set(key.toLowerCase(), { label: key, count: 0 });
      }
    }
    for (const it of items) {
      const key = (it.brandName || 'Tanpa Brand').trim();
      const lower = key.toLowerCase();
      const cur = seen.get(lower);
      if (cur) {
        cur.count += 1;
      } else {
        seen.set(lower, { label: key, count: 1 });
      }
    }
    return Array.from(seen.values()).filter((entry) => entry.count > 0);
  }, [brands, items]);

  const scopedItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items
      .filter((it) => {
        if (
          brandScope !== 'All' &&
          it.brandName.trim().toLowerCase() !== brandScope.trim().toLowerCase()
        ) {
          return false;
        }
        if (statusScope !== 'All' && it.status !== statusScope) {
          return false;
        }
        if (q) {
          const hay = `${it.title} ${it.brandName} ${it.channel} ${it.contentType} ${it.body}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(a.updatedAt || 0).getTime();
        const tb = new Date(b.updatedAt || 0).getTime();
        return tb - ta;
      });
  }, [items, brandScope, statusScope, searchTerm]);

  const isLaluScope = useMemo(() => {
    if (brandScope !== 'All') {
      return brandScope.trim().toLowerCase().includes('lalu mahendra');
    }
    return items.some((it) => it.brandName.trim().toLowerCase().includes('lalu mahendra'));
  }, [brandScope, items]);

  // Smart preset buckets computed from current scopedItems
  const smartBuckets = useMemo(() => {
    const nowMs = Date.now();
    const allDrafts = scopedItems.filter((it) => it.status === 'Draft');
    const oldDrafts = scopedItems.filter((it) => {
      if (it.status !== 'Draft') return false;
      if (it.scheduledFor) return false;
      const t = new Date(it.updatedAt || 0).getTime();
      return !Number.isNaN(t) && nowMs - t >= SEVEN_DAYS_MS;
    });
    const noVisualNonPublished = scopedItems.filter(
      (it) => it.status !== 'Published' && !hasVisualAsset(it) && !it.visualDraft
    );

    // Duplicate title detector: keep newest/most-complete item per brand+title, flag older extras
    const groupedByTitle = new Map<string, ContentQueueItem[]>();
    for (const it of scopedItems) {
      const key = normalizeTitleKey(it);
      const list = groupedByTitle.get(key) ?? [];
      list.push(it);
      groupedByTitle.set(key, list);
    }
    const duplicateExtras: ContentQueueItem[] = [];
    for (const list of groupedByTitle.values()) {
      if (list.length <= 1) continue;
      const ranked = [...list].sort((a, b) => {
        const pubDiff = Number(b.status === 'Published') - Number(a.status === 'Published');
        if (pubDiff !== 0) return pubDiff;
        const visDiff = Number(hasVisualAsset(b)) - Number(hasVisualAsset(a));
        if (visDiff !== 0) return visDiff;
        return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
      });
      duplicateExtras.push(...ranked.slice(1));
    }

    const laluOldNonPhase1 = scopedItems.filter(
      (it) =>
        it.brandName.trim().toLowerCase().includes('lalu mahendra') &&
        it.status !== 'Published' &&
        !LALU_PHASE1_ID_SET.has(it.id)
    );

    const laluReadyToMarkPublished = items.filter(
      (it) => LALU_ALREADY_LIVE_IDS.has(it.id) && it.status !== 'Published'
    );

    return {
      allDrafts,
      oldDrafts,
      noVisualNonPublished,
      duplicateExtras,
      laluOldNonPhase1,
      laluReadyToMarkPublished,
    };
  }, [scopedItems, items]);

  if (!isOpen) return null;

  const selectedSet = new Set(selectedIds);
  const selectedItems = items.filter((it) => selectedSet.has(it.id));

  const toggleItem = (id: string) => {
    setConfirmDeleteStep(false);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const applySelection = (targetList: ContentQueueItem[], label: string) => {
    setConfirmDeleteStep(false);
    const ids = targetList.map((it) => it.id);
    setSelectedIds(ids);
    if (ids.length === 0) {
      onNotify(`Tidak ada item yang cocok dengan filter "${label}".`);
    } else {
      onNotify(`${ids.length} item ditandai (${label}). Periksa daftar lalu pilih aksi di bawah.`);
    }
  };

  const handleConfirmStatusChange = (nextStatus: QueueStatus) => {
    if (selectedItems.length === 0) return;
    onBulkUpdateStatus(selectedItems, nextStatus);
    setSelectedIds([]);
    setConfirmDeleteStep(false);
  };

  const handleConfirmDelete = () => {
    if (selectedItems.length === 0) return;
    const ids = selectedItems.map((it) => it.id);
    onBulkDelete(ids);
    setSelectedIds([]);
    setConfirmDeleteStep(false);
    onNotify(`${ids.length} draft/konten berhasil dihapus permanen dari Content Queue & Cloud.`);
  };

  const handleQuickMarkLaluLive = () => {
    if (smartBuckets.laluReadyToMarkPublished.length === 0) return;
    onBulkUpdateStatus(smartBuckets.laluReadyToMarkPublished, 'Published');
    onNotify(
      `${smartBuckets.laluReadyToMarkPublished.length} konten yang sudah tayang (#0 / #4) ditandai sebagai Published.`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0D1117]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="queue-cleanup-title"
    >
      <div className="w-full sm:max-w-3xl max-h-[92dvh] bg-white sm:rounded-2xl rounded-t-2xl border border-[#DDD4C7] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#162A47] text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#F59E3F] shrink-0" />
              <h3 id="queue-cleanup-title" className="text-sm sm:text-base font-bold leading-snug">
                Asisten Rapikan &amp; Hapus Massal Antrean
              </h3>
            </div>
            <p className="text-[11px] sm:text-xs text-white/75 mt-1">
              Pilih draft lama dalam 1 klik, cek ulang daftarnya, lalu arsipkan atau hapus permanen sekaligus.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup asisten rapikan antrean"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#FAF6F0]">
          {/* Built-in Step-by-Step Guide (Collapsible) */}
          <div className="rounded-xl bg-white border border-[#E6DFD5] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left bg-[#FFF8F0] hover:bg-[#FFF2E2] transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                <HelpCircle className="w-3.5 h-3.5 text-[#E87D1E] shrink-0" />
                <span>Panduan Cara Kerja (3 Langkah Aman)</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#64748B] transition-transform ${
                  showGuide ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showGuide && (
              <ol className="px-3.5 py-3 text-[11px] sm:text-xs text-[#334155] space-y-1.5 border-t border-[#F0E6D8]">
                <li>
                  <strong className="text-[#162A47]">1. Pilih Cepat atau Centang Manual:</strong>{' '}
                  Filter brand yang ingin dirapikan, lalu klik tombol <em>Pilih Cepat</em> (misal{' '}
                  <strong>Semua Draft</strong> atau <strong>Duplikat Judul</strong>) — langkah ini{' '}
                  <strong>hanya mencentang</strong>, belum menghapus apa pun.
                </li>
                <li>
                  <strong className="text-[#162A47]">2. Cek Ulang Daftar:</strong> Periksa item yang
                  tercentang di bawah. Ketuk kartu mana saja untuk melepas centang jika ide tersebut
                  masih ingin disimpan.
                </li>
                <li>
                  <strong className="text-[#162A47]">3. Eksekusi Aksi Aman:</strong> Klik{' '}
                  <strong>Turunkan ke Draft</strong> (simpan tanpa hapus),{' '}
                  <strong>Tandai Published</strong> (untuk konten yang sudah tayang), atau{' '}
                  <strong>Hapus Permanen</strong> (wajib klik konfirmasi 2x, otomatis bersih di
                  Cloud).
                </li>
              </ol>
            )}
          </div>

          {/* 1-Click Quick Fix for Lalu Mahendra #0 & #4 */}
          {isLaluScope && smartBuckets.laluReadyToMarkPublished.length > 0 && (
            <div className="p-3 rounded-xl bg-[#EEF7F4] border border-[#1A7A62]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs text-[#145343]">
                <strong className="block font-bold">
                  Konten Lalu Mahendra yang Sudah Tayang Terdeteksi ({smartBuckets.laluReadyToMarkPublished.length})
                </strong>
                <span className="text-[11px]">
                  Tandai <strong>#0 Story Highlight</strong> &amp; <strong>#4 Carousel</strong>{' '}
                  menjadi <strong>Published</strong> agar antrean <em>In Production</em> bersih.
                </span>
              </div>
              <button
                type="button"
                onClick={handleQuickMarkLaluLive}
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Tandai Published</span>
              </button>
            </div>
          )}

          {/* Scope Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              aria-label="Pilih brand yang akan dirapikan"
              value={brandScope}
              onChange={(e) => {
                setBrandScope(e.target.value);
                setSelectedIds([]);
                setConfirmDeleteStep(false);
              }}
              className="h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            >
              <option value="All">Semua Brand ({items.length})</option>
              {brandOptions.map((opt) => (
                <option key={opt.label} value={opt.label}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter status konten"
              value={statusScope}
              onChange={(e) => {
                setStatusScope(e.target.value as QueueStatus | 'All');
                setConfirmDeleteStep(false);
              }}
              className="h-9 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
            >
              <option value="All">Semua Status</option>
              <option value="Draft">Draft saja</option>
              <option value="In Production">In Production</option>
              <option value="Approved">Approved</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Published">Published</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari judul / kanal..."
                className="w-full h-9 pl-8 pr-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>
          </div>

          {/* 1-Click Smart Selection Chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Pilih Cepat (Hanya Mencentang)
              </span>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => applySelection(scopedItems, 'Semua di daftar ini')}
                  disabled={scopedItems.length === 0}
                  className="font-semibold text-[#162A47] hover:text-[#E87D1E] underline disabled:opacity-40"
                >
                  Pilih Semua ({scopedItems.length})
                </button>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds([]);
                      setConfirmDeleteStep(false);
                    }}
                    className="font-semibold text-[#64748B] hover:text-[#162A47] underline"
                  >
                    Kosongkan
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {isLaluScope && smartBuckets.laluOldNonPhase1.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    applySelection(smartBuckets.laluOldNonPhase1, 'Draft Lama Non-Fase 1')
                  }
                  className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#9A3412] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FDBA74] rounded-lg"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#E87D1E]" />
                  <span>Draft Lama Non-Fase 1 ({smartBuckets.laluOldNonPhase1.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => applySelection(smartBuckets.allDrafts, 'Semua Draft')}
                disabled={smartBuckets.allDrafts.length === 0}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-40"
              >
                <span>Semua Draft ({smartBuckets.allDrafts.length})</span>
              </button>

              <button
                type="button"
                onClick={() => applySelection(smartBuckets.oldDrafts, 'Draft Lama > 7 Hari')}
                disabled={smartBuckets.oldDrafts.length === 0}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-40"
              >
                <span>Draft &gt; 7 Hari ({smartBuckets.oldDrafts.length})</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  applySelection(smartBuckets.noVisualNonPublished, 'Belum Ada Visual')
                }
                disabled={smartBuckets.noVisualNonPublished.length === 0}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-40"
              >
                <span>Belum Ada Visual ({smartBuckets.noVisualNonPublished.length})</span>
              </button>

              <button
                type="button"
                onClick={() => applySelection(smartBuckets.duplicateExtras, 'Duplikat Judul')}
                disabled={smartBuckets.duplicateExtras.length === 0}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg disabled:opacity-40"
              >
                <span>Duplikat Judul ({smartBuckets.duplicateExtras.length})</span>
              </button>
            </div>
          </div>

          {/* Interactive Item Checklist */}
          <div className="space-y-2">
            {scopedItems.length === 0 ? (
              <div className="p-6 text-center bg-white rounded-xl border border-[#E6DFD5] text-xs text-[#64748B]">
                Tidak ada konten pada filter ini. Coba ganti pilihan Brand atau Status di atas.
              </div>
            ) : (
              scopedItems.map((it) => {
                const checked = selectedSet.has(it.id);
                const isPhase1Core = LALU_PHASE1_ID_SET.has(it.id);
                const visualReady = hasVisualAsset(it);

                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => toggleItem(it.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                      checked
                        ? 'bg-[#FFF5EB] border-[#E87D1E] ring-1 ring-[#E87D1E]/35'
                        : 'bg-white border-[#E6DFD5] hover:border-[#C9BFAF]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-[#E87D1E] border-[#E87D1E] text-white'
                          : 'bg-white border-[#CBD5E1] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold rounded border ${
                            STATUS_BADGE_CLASS[it.status]
                          }`}
                        >
                          {it.status}
                        </span>
                        <span className="text-[10px] font-semibold text-[#64748B]">
                          {it.brandName} · {it.channel}
                        </span>
                        {isPhase1Core && (
                          <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#162A47] text-white">
                            Paket Fase 1
                          </span>
                        )}
                        {visualReady && (
                          <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded bg-[#EEF7F4] text-[#14634F]">
                            Ada Visual
                          </span>
                        )}
                      </div>

                      <div className="text-xs sm:text-[13px] font-bold text-[#162A47] leading-snug line-clamp-2">
                        {it.title}
                      </div>

                      <div className="text-[11px] text-[#64748B] flex flex-wrap items-center gap-2">
                        <span>Diubah: {formatShortDate(it.updatedAt)}</span>
                        {it.scheduledFor && <span>· Jadwal: {it.scheduledFor}</span>}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-white border-t border-[#E6DFD5] shrink-0 space-y-2.5">
          {confirmDeleteStep ? (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2 text-xs text-[#991B1B]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Konfirmasi Hapus Permanen:</strong> {selectedItems.length} item terpilih
                  akan dihapus dari Content Queue &amp; Cloud dan tidak bisa dibatalkan.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteStep(false)}
                  className="h-9 px-3 text-xs font-semibold text-[#475569] bg-white hover:bg-slate-50 border border-[#CBD5E1] rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Ya, Hapus {selectedItems.length} Item</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs font-bold text-[#162A47]">
                {selectedItems.length > 0 ? (
                  <span>
                    <span className="font-mono text-[#E87D1E]">{selectedItems.length}</span> item
                    siap dirapikan
                  </span>
                ) : (
                  <span className="text-[#64748B] font-medium">
                    Centang minimal 1 item untuk mulai merapikan
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={selectedItems.length === 0}
                  onClick={() => handleConfirmStatusChange('Draft')}
                  className="inline-flex items-center justify-center gap-1 h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#EFE7DC] border border-[#DDD4C7] rounded-lg disabled:opacity-40 whitespace-nowrap"
                >
                  <Archive className="w-3.5 h-3.5 shrink-0" />
                  <span>→ Draft</span>
                </button>

                <button
                  type="button"
                  disabled={selectedItems.length === 0}
                  onClick={() => handleConfirmStatusChange('Published')}
                  className="inline-flex items-center justify-center gap-1 h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-40 whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>→ Published</span>
                </button>

                <button
                  type="button"
                  disabled={selectedItems.length === 0}
                  onClick={() => setConfirmDeleteStep(true)}
                  className="inline-flex items-center justify-center gap-1 h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg disabled:opacity-40 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Hapus ({selectedItems.length})</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
