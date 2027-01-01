import { Check, ChevronDown, ChevronUp, Copy, Download, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  exportInstagramAuditPromptPdf,
  INSTAGRAM_AUDIT_PROMPT_META,
  type InstagramAuditPromptVariant,
} from '../shared/instagramAuditPromptTemplates';

interface PromptCopyHelperBarProps {
  variant: InstagramAuditPromptVariant;
  onNotify?: (message: string) => void;
}

export function PromptCopyHelperBar({ variant, onNotify }: PromptCopyHelperBarProps) {
  const meta = INSTAGRAM_AUDIT_PROMPT_META[variant];
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [downloading, setDownloading] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(meta.prompt);
      setCopied(true);
      onNotify?.(`${meta.copyLabel} berhasil disalin ke clipboard.`);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setShowPreview(true);
    }
  }

  async function handleDownloadPdf() {
    if (downloading) return;
    setDownloading(true);
    try {
      const filename = await exportInstagramAuditPromptPdf(variant);
      onNotify?.(`PDF Prompt berhasil diunduh: ${filename}`);
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Gagal membuat file PDF prompt.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="p-3.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-2.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <Sparkles className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-bold text-[#162A47]">{meta.title} (Gratis / CTA):</span>{' '}
            <span className="text-[#475569]">{meta.shortHelper}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              copied
                ? 'bg-[#1A7A62] text-white'
                : 'bg-[#162A47] hover:bg-[#1E385D] text-white'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Prompt Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{meta.copyLabel}</span>
              </>
            )}
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#1A7A62] bg-white hover:bg-[#E6F4F0] border border-[#1A7A62]/40 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>Unduh PDF Prompt</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#475569] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap"
          >
            <span>{showPreview ? 'Tutup' : 'Lihat'}</span>
            {showPreview ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {showPreview && (
        <div className="pt-2 border-t border-[#E6DFD5]">
          <pre className="max-h-64 overflow-y-auto p-3.5 bg-white border border-[#DDD4C7] rounded-lg text-[11px] font-mono text-[#1E293B] whitespace-pre-wrap leading-relaxed select-all">
            {meta.prompt}
          </pre>
        </div>
      )}
    </div>
  );
}
