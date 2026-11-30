import { Loader2, RefreshCw } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface RefineBarProps {
  agentLabel: string;
  revisionCount: number;
  isRevising: boolean;
  error?: string | null;
  suggestions: string[];
  onRevise: (feedback: string) => Promise<void>;
}

export function RefineBar({
  agentLabel,
  revisionCount,
  isRevising,
  error,
  suggestions,
  onRevise,
}: RefineBarProps) {
  const [feedback, setFeedback] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = feedback.trim();
    if (!trimmed || isRevising) return;
    await onRevise(trimmed);
    setFeedback('');
  }

  return (
    <div className="mt-6 pt-5 border-t border-[#E6DFD5]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-semibold text-[#162A47]">
            Refine / Revise — {agentLabel}
          </h4>
          <p className="text-xs text-[#64748B] mt-0.5">
            Berikan arahan spesifik untuk merevisi hasil agen ini saja tanpa mengulang seluruh pipeline.
          </p>
        </div>
        {revisionCount > 0 && (
          <span className="font-mono text-xs text-[#1A7A62] font-medium tabular-nums">
            Revisi ke-{revisionCount}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          disabled={isRevising}
          placeholder="Contoh: Buat hook lebih agresif, persingkat paragraf, atau tekan urgensi promo..."
          className="flex-1 h-10 px-3.5 text-sm text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg placeholder:text-[#94A3B8] focus:border-[#E87D1E] focus:outline-none disabled:bg-[#F7F3EC]"
        />
        <button
          type="submit"
          disabled={isRevising || !feedback.trim()}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-semibold text-white bg-[#E87D1E] rounded-lg hover:bg-[#D26D14] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          {isRevising ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Merevisi...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              <span>Terapkan Revisi</span>
            </>
          )}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2 mt-2.5">
        <span className="text-xs text-[#64748B]">Saran cepat:</span>
        {suggestions.map((item) => (
          <button
            key={item}
            type="button"
            disabled={isRevising}
            onClick={() => setFeedback(item)}
            className="px-2.5 py-1 text-xs font-medium text-[#162A47] bg-[#F7F3EC] hover:bg-[#EFE7DC] border border-[#E6DFD5] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-2.5 text-xs font-medium text-[#DF5B42]" role="alert">
          Revisi gagal: {error}
        </p>
      )}
    </div>
  );
}
