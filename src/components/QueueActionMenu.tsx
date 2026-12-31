import {
  AudioLines,
  Check,
  CheckCircle2,
  Clapperboard,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Lock,
  MonitorPlay,
  Pencil,
  Repeat,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import type { ContentQueueItem } from '../shared/marketingTypes';

interface QueueActionMenuProps {
  item: ContentQueueItem;
  canEdit: boolean;
  isCheckingGuardrail: boolean;
  isSendingWebhook: boolean;
  isCopied: boolean;
  webhookTargetLabel: string;
  hasSeoStudioHandler: boolean;
  microToolUrl?: string;
  microToolLocked?: boolean;
  onRequestMicroToolUpgrade?: () => void;
  onClose: () => void;
  onEdit: () => void;
  onOpenVisualStudio: () => void;
  onOpenPreview: () => void;
  onOpenTeleprompter: () => void;
  onOpenVoiceover: () => void;
  onSendWebhook: () => void;
  onRunGuardrail: () => void;
  onRepurpose: () => void;
  onSendToSeoStudio: () => void;
  onTogglePublished: () => void;
  onCopyBody: () => void;
  onDelete: () => void;
}

export function QueueActionMenu({
  item,
  canEdit,
  isCheckingGuardrail,
  isSendingWebhook,
  isCopied,
  webhookTargetLabel,
  hasSeoStudioHandler,
  microToolUrl,
  microToolLocked = false,
  onRequestMicroToolUpgrade,
  onClose,
  onEdit,
  onOpenVisualStudio,
  onOpenPreview,
  onOpenTeleprompter,
  onOpenVoiceover,
  onSendWebhook,
  onRunGuardrail,
  onRepurpose,
  onSendToSeoStudio,
  onTogglePublished,
  onCopyBody,
  onDelete,
}: QueueActionMenuProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  function runAndClose(action: () => void) {
    onClose();
    action();
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end md:items-center justify-center bg-[#0B1524]/50 backdrop-blur-xs md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Menu aksi untuk ${item.title}`}
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-sm bg-white border-t md:border border-[#E6DFD5] rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden max-h-[85dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-[#DDD4C7]" />
        </div>

        {/* Header */}
        <div className="px-4 py-3 border-b border-[#E6DFD5] flex items-start justify-between gap-3 shrink-0 bg-[#FAF6F0]">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#162A47] line-clamp-2 leading-snug">
              {item.title}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 truncate">
              {item.brandName} · {item.channel} · {item.status}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu aksi"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#162A47] hover:bg-[#EBE2D7] shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action List */}
        <div className="overflow-y-auto p-2 space-y-0.5">
          {canEdit && (
            <button
              type="button"
              onClick={() => runAndClose(onEdit)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] transition-colors"
            >
              <Pencil className="w-4 h-4 text-[#475569] shrink-0" />
              <div className="min-w-0">
                <div>Edit Naskah &amp; Pengaturan</div>
                <div className="text-[11px] font-normal text-[#64748B]">
                  Ubah caption, jadwal, tag, atau kolaborator
                </div>
              </div>
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={() => runAndClose(onOpenVisualStudio)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] transition-colors"
            >
              <ImageIcon className="w-4 h-4 text-[#1A7A62] shrink-0" />
              <div className="min-w-0">
                <div>{item.imageUrl ? 'Edit Poster / Carousel' : 'Buka Visual Studio'}</div>
                <div className="text-[11px] font-normal text-[#64748B]">
                  Desain poster, slide carousel, atau Foto → Video Flow
                </div>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => runAndClose(onOpenPreview)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] transition-colors"
          >
            <Smartphone className="w-4 h-4 text-[#162A47] shrink-0" />
            <div className="min-w-0">
              <div>Pratinjau HP &amp; Review Klien</div>
              <div className="text-[11px] font-normal text-[#64748B]">
                Lihat tampilan feed/reels dan status persetujuan
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => runAndClose(onOpenTeleprompter)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] transition-colors"
          >
            <MonitorPlay className="w-4 h-4 text-[#E87D1E] shrink-0" />
            <div className="min-w-0">
              <div>Teleprompter &amp; B-Roll Flow</div>
              <div className="text-[11px] font-normal text-[#64748B]">
                Baca naskah rekam atau susun B-Roll Google Flow
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => runAndClose(onOpenVoiceover)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] transition-colors"
          >
            <AudioLines className="w-4 h-4 text-[#1A7A62] shrink-0" />
            <div className="min-w-0">
              <div>Voiceover AI (Text → Audio)</div>
              <div className="text-[11px] font-normal text-[#64748B]">
                Ubah naskah jadi suara 1–2 pembicara &amp; unduh .WAV
              </div>
            </div>
          </button>

          {microToolUrl &&
            (microToolLocked ? (
              <button
                type="button"
                onClick={() => runAndClose(() => onRequestMicroToolUpgrade?.())}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#475569] hover:bg-[#FEF3E7] transition-colors"
              >
                <Lock className="w-4 h-4 text-[#D97706] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span>Jadikan Micro-Tool</span>
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#FEF3E7] text-[#B45309] border border-[#FCD34D] rounded">
                      PRO
                    </span>
                  </div>
                  <div className="text-[11px] font-normal text-[#64748B]">
                    Upgrade ke Pro untuk Bridge 1-klik ke obee Business Machine
                  </div>
                </div>
              </button>
            ) : (
              <a
                href={microToolUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#4338CA] hover:bg-[#EEF2FF] active:bg-[#E0E7FF] transition-colors"
              >
                <Wrench className="w-4 h-4 text-[#4F46E5] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span>Jadikan Micro-Tool</span>
                    <ExternalLink className="w-3 h-3 text-[#6366F1] shrink-0" />
                  </div>
                  <div className="text-[11px] font-normal text-[#64748B]">
                    Buka Tab Tool &amp; Canvas di obee Business Machine
                  </div>
                </div>
              </a>
            ))}

          {canEdit && (
            <>
              <div className="my-1.5 border-t border-[#E6DFD5]" />

              <button
                type="button"
                disabled={isSendingWebhook}
                onClick={() => runAndClose(onSendWebhook)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#D26D14] hover:bg-[#FEF3E7] active:bg-[#FDE6CE] disabled:opacity-50 transition-colors"
              >
                {isSendingWebhook ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Send className="w-4 h-4 shrink-0" />
                )}
                <div className="min-w-0">
                  <div>Kirim Sekarang ke Webhook</div>
                  <div className="text-[11px] font-normal text-[#9A3412]/80 truncate">
                    Langsung tayang detik ini · {webhookTargetLabel}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onRepurpose)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] transition-colors"
              >
                <Repeat className="w-4 h-4 text-[#1A7A62] shrink-0" />
                <div className="min-w-0">
                  <div>Repurpose ke 4 Kanal AI</div>
                  <div className="text-[11px] font-normal text-[#64748B]">
                    Pecah ke Carousel, Reels, LinkedIn &amp; WA/Email
                  </div>
                </div>
              </button>

              {hasSeoStudioHandler && (
                <button
                  type="button"
                  onClick={() => runAndClose(onSendToSeoStudio)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] transition-colors"
                >
                  <Clapperboard className="w-4 h-4 text-[#162A47] shrink-0" />
                  <div className="min-w-0">
                    <div>Kembangkan di SEO / Script Studio</div>
                    <div className="text-[11px] font-normal text-[#64748B]">
                      Ubah jadi Artikel Blog CEO atau Script Video
                    </div>
                  </div>
                </button>
              )}

              <button
                type="button"
                disabled={isCheckingGuardrail}
                onClick={() => runAndClose(onRunGuardrail)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] disabled:opacity-50 transition-colors"
              >
                {isCheckingGuardrail ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#1A7A62] shrink-0" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#1A7A62] shrink-0" />
                )}
                <div className="min-w-0">
                  <div>Cek Brand &amp; Ad Policy Guardrail</div>
                  <div className="text-[11px] font-normal text-[#64748B]">
                    Audit kepatuhan tone brand &amp; aturan iklan
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onTogglePublished)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] transition-colors"
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    item.status === 'Published' ? 'text-[#1A7A62]' : 'text-[#64748B]'
                  }`}
                />
                <div className="min-w-0">
                  <div>
                    {item.status === 'Published'
                      ? 'Batalkan Status Sudah Tayang'
                      : 'Tandai Sudah Tayang (Published)'}
                  </div>
                </div>
              </button>
            </>
          )}

          <div className="my-1.5 border-t border-[#E6DFD5]" />

          <button
            type="button"
            onClick={() => runAndClose(onCopyBody)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#162A47] hover:bg-[#FAF6F0] active:bg-[#F2EAE0] transition-colors"
          >
            {isCopied ? (
              <Check className="w-4 h-4 text-[#1A7A62] shrink-0" />
            ) : (
              <Copy className="w-4 h-4 text-[#475569] shrink-0" />
            )}
            <span>{isCopied ? 'Teks Konten Disalin' : 'Salin Teks Konten'}</span>
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={() => runAndClose(onDelete)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-left text-xs font-semibold text-[#DF5B42] hover:bg-[#FEF2F0] active:bg-[#FDE4DF] transition-colors"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Hapus dari Content Queue</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
