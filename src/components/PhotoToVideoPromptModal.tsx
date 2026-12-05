import { Film, X } from 'lucide-react';
import { PhotoToVideoPromptPanel } from './PhotoToVideoPromptPanel';
import type {
  BrandBrain,
  ImageAspectRatio,
  OutputLanguage,
  PhotoToVideoAspectRatio,
} from '../shared/marketingTypes';

interface PhotoToVideoPromptModalProps {
  activeBrand: BrandBrain;
  targetLabel: string;
  initialPhotoDataUrl?: string | null;
  aspectRatio: ImageAspectRatio;
  contextNote?: string;
  language?: OutputLanguage;
  onNotify?: (message: string) => void;
  onClose: () => void;
}

function mapToVideoAspectRatio(ratio: ImageAspectRatio): PhotoToVideoAspectRatio {
  if (ratio === '16:9') return '16:9';
  if (ratio === '1:1') return '1:1';
  return '9:16';
}

export function PhotoToVideoPromptModal({
  activeBrand,
  targetLabel,
  initialPhotoDataUrl,
  aspectRatio,
  contextNote,
  language,
  onNotify,
  onClose,
}: PhotoToVideoPromptModalProps) {
  return (
    <div
      className="fixed inset-0 z-[95] bg-[#0B1524]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Foto ke Prompt Video Google Flow"
    >
      <div className="w-full max-w-3xl max-h-[92vh] bg-[#FAF6F1] border border-[#DDD4C7] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#162A47] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#1A7A62]/30 border border-[#5EEAD4]/40 flex items-center justify-center shrink-0">
              <Film className="w-4 h-4 text-[#5EEAD4]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                Foto → Prompt Video Google Flow
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                {targetLabel} · {activeBrand.brandName}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <PhotoToVideoPromptPanel
            theme="light"
            brand={activeBrand}
            language={language ?? activeBrand.defaultLanguage}
            initialPhotoDataUrl={initialPhotoDataUrl}
            defaultAspectRatio={mapToVideoAspectRatio(aspectRatio)}
            contextNote={contextNote}
            onNotify={onNotify}
          />
        </div>
      </div>
    </div>
  );
}
