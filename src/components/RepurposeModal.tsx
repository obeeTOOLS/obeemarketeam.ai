import {
  Check,
  Copy,
  Layers,
  Loader2,
  Plus,
  Repeat,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { requestContentRepurpose } from '../lib/apiClient';
import { buildQueueItemFromRepurposed } from '../lib/exporters';
import type {
  BrandBrain,
  ContentQueueItem,
  ContentRepurposeOutput,
  RepurposeTargetChannel,
} from '../shared/marketingTypes';

interface RepurposeModalProps {
  brand: BrandBrain;
  sourceItem: ContentQueueItem;
  onAddItemsToQueue: (items: ContentQueueItem[]) => void;
  onClose: () => void;
  onNotify: (message: string) => void;
}

const TARGET_OPTIONS: Array<{
  key: RepurposeTargetChannel;
  label: string;
  subtitle: string;
}> = [
  {
    key: 'ig-carousel',
    label: 'IG Carousel 5–7 Slide',
    subtitle: 'Dipecah per paragraf siap masuk Visual Studio Carousel',
  },
  {
    key: 'reels-tiktok',
    label: 'Script Reels / TikTok (45s)',
    subtitle: 'Naskah lisan + cue [VISUAL] siap Teleprompter & Shot List',
  },
  {
    key: 'linkedin-threads',
    label: 'Post Otoritas LinkedIn / Threads',
    subtitle: 'Refleksi tajam & paragraf lapang untuk diskusi audiens',
  },
  {
    key: 'wa-email',
    label: 'WhatsApp Broadcast / Email',
    subtitle: 'Pesan personal hangat siap kirim ke klien / komunitas',
  },
];

export function RepurposeModal({
  brand,
  sourceItem,
  onAddItemsToQueue,
  onClose,
  onNotify,
}: RepurposeModalProps) {
  const [selectedTargets, setSelectedTargets] = useState<RepurposeTargetChannel[]>([
    'ig-carousel',
    'reels-tiktok',
    'linkedin-threads',
    'wa-email',
  ]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ContentRepurposeOutput | null>(null);
  const [checkedKeys, setCheckedKeys] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function toggleTarget(key: RepurposeTargetChannel) {
    setSelectedTargets((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  async function handleGenerate() {
    if (selectedTargets.length === 0) {
      setError('Pilih minimal 1 kanal tujuan untuk di-repurpose.');
      return;
    }
    setIsGenerating(true);
    setError(null);
    try {
      const resp = await requestContentRepurpose({
        brand,
        sourceTitle: sourceItem.title,
        sourceChannel: sourceItem.channel,
        sourceBody: sourceItem.body,
        targets: selectedTargets,
        language: brand.defaultLanguage,
      });
      setResult(resp.data);
      const nextChecked: Record<string, boolean> = {};
      resp.data.assets.forEach((a, idx) => {
        nextChecked[`${a.targetKey}_${idx}`] = true;
      });
      setCheckedKeys(nextChecked);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengubah konten ke multi-kanal dengan AI.'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleAddSelectedToQueue() {
    if (!result) return;
    const chosen = result.assets.filter((a, idx) => checkedKeys[`${a.targetKey}_${idx}`]);
    if (chosen.length === 0) {
      setError('Centang minimal 1 hasil adaptasi untuk dimasukkan ke Content Queue.');
      return;
    }
    const queueItems = chosen.map((asset, idx) =>
      buildQueueItemFromRepurposed(asset, {
        brandName: sourceItem.brandName || brand.brandName,
        sourceTitle: sourceItem.title,
        staggerIndex: idx,
      })
    );
    onAddItemsToQueue(queueItems);
    onNotify(
      `${queueItems.length} konten hasil Repurpose otomatis masuk ke Content Queue (status Draft).`
    );
    onClose();
  }

  const checkedCount = result
    ? result.assets.filter((a, idx) => checkedKeys[`${a.targetKey}_${idx}`]).length
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#162A47]/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Repurpose Multi-Kanal AI"
    >
      <div className="bg-white border border-[#E6DFD5] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="bg-[#162A47] px-5 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#5EEAD4]">
              <Repeat className="w-3.5 h-3.5" />
              <span>Content Multiplier · Brand Brain {brand.brandName}</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white truncate mt-0.5">
              Repurpose 1 Konten ke Multi-Kanal
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela Repurpose"
            className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Tutup</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#FAF6F0]/60">
          {/* Source summary */}
          <div className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-1">
            <div className="text-xs text-[#64748B]">
              Konten Sumber · <span className="font-semibold text-[#162A47]">{sourceItem.channel}</span> ·{' '}
              <span>{sourceItem.contentType}</span>
            </div>
            <div className="text-sm font-bold text-[#162A47]">{sourceItem.title}</div>
            <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
              {sourceItem.body}
            </p>
          </div>

          {/* Target Channel Selector */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#162A47]">
                Pilih Kanal Tujuan Adaptasi ({selectedTargets.length} dipilih)
              </h3>
              <button
                type="button"
                disabled={isGenerating || selectedTargets.length === 0}
                onClick={handleGenerate}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-50 whitespace-nowrap"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengadaptasi ke {selectedTargets.length} Kanal...</span>
                  </>
                ) : (
                  <>
                    <Layers className="w-3.5 h-3.5" />
                    <span>
                      {result
                        ? `Generate Ulang (${selectedTargets.length} Kanal)`
                        : `Generate ${selectedTargets.length} Format Sekarang`}
                    </span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TARGET_OPTIONS.map((opt) => {
                const active = selectedTargets.includes(opt.key);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleTarget(opt.key)}
                    className={`text-left p-3 rounded-xl border transition-colors flex items-start gap-3 ${
                      active
                        ? 'bg-white border-[#1A7A62] ring-1 ring-[#1A7A62]/30'
                        : 'bg-white/70 border-[#E6DFD5] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                        active
                          ? 'bg-[#1A7A62] border-[#1A7A62] text-white'
                          : 'bg-white border-[#CBD5E1]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#162A47]">{opt.label}</div>
                      <div className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                        {opt.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#DF5B42]" role="alert">
              {error}
            </p>
          )}

          {/* Results */}
          {result && (
            <div className="space-y-3 pt-2 border-t border-[#E6DFD5]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#1A7A62]">
                    Inti Pesan Lintas Kanal
                  </div>
                  <p className="text-xs text-[#334155] mt-0.5">{result.coreMessage}</p>
                </div>
                <button
                  type="button"
                  disabled={checkedCount === 0}
                  onClick={handleAddSelectedToQueue}
                  className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Masukkan {checkedCount} Konten ke Queue</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {result.assets.map((asset, idx) => {
                  const key = `${asset.targetKey}_${idx}`;
                  const isChecked = Boolean(checkedKeys[key]);
                  return (
                    <div
                      key={key}
                      className={`bg-white border rounded-xl p-4 flex flex-col justify-between gap-3 ${
                        isChecked ? 'border-[#1A7A62]/60' : 'border-[#E6DFD5] opacity-75'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <label className="inline-flex items-start gap-2 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) =>
                                setCheckedKeys((prev) => ({
                                  ...prev,
                                  [key]: e.target.checked,
                                }))
                              }
                              className="mt-0.5 accent-[#1A7A62]"
                            />
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-[#1A7A62]">
                                {asset.channel} · {asset.contentType}
                              </div>
                              <div className="text-sm font-bold text-[#162A47] leading-snug">
                                {asset.title}
                              </div>
                            </div>
                          </label>

                          <button
                            type="button"
                            onClick={() => {
                              const full = [
                                asset.hook,
                                asset.body,
                                asset.cta,
                                asset.hashtags.join(' '),
                              ]
                                .filter(Boolean)
                                .join('\n\n');
                              navigator.clipboard?.writeText(full);
                              setCopiedKey(key);
                              setTimeout(() => setCopiedKey(null), 1500);
                            }}
                            aria-label={`Salin hasil ${asset.channel}`}
                            className="p-1.5 text-[#475569] hover:text-[#162A47] rounded-md hover:bg-[#FAF6F0] shrink-0"
                          >
                            {copiedKey === key ? (
                              <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {asset.hook && (
                          <div className="text-xs text-[#162A47] bg-[#FAF6F0] px-2.5 py-1.5 rounded-lg">
                            <span className="font-semibold text-[#D26D14]">Hook: </span>
                            {asset.hook}
                          </div>
                        )}

                        <div className="text-xs text-[#334155] whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto pr-1">
                          {asset.body}
                        </div>

                        {asset.visualCue && (
                          <div className="text-[11px] text-[#475569] pt-1.5 border-t border-[#F1EAE0]">
                            <span className="font-semibold text-[#162A47]">Arah Visual: </span>
                            {asset.visualCue}
                          </div>
                        )}
                      </div>

                      {asset.cta && (
                        <div className="text-[11px] font-medium text-[#1A7A62] pt-2 border-t border-[#E6DFD5]">
                          CTA: {asset.cta}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-white border-t border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-[#64748B]">
            Hasil Repurpose dijadwalkan otomatis bertahap (+24 jam per item) dan bisa langsung masuk Teleprompter atau Carousel Studio.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3 text-xs font-semibold text-[#475569] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg"
            >
              Batal
            </button>
            {result && (
              <button
                type="button"
                disabled={checkedCount === 0}
                onClick={handleAddSelectedToQueue}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan {checkedCount} ke Queue</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
